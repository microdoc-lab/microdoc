using MicroDoc.Models;
using MicroDoc.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Options;
using System.Diagnostics;
using System.Net;
using System.Security.Claims;
using static MicroDoc.Services.DocumentParser;

namespace MicroDoc.Controllers
{
    [AutoValidateAntiforgeryToken]
    public class HomeController : Controller
    {
        private readonly ILogger<HomeController> _logger;
        private readonly IOptions<MicroDocOptions> _microDocOptions;
        private readonly DomainOptions _domainOptions;
        private readonly DocChangeService _docChangeService;
        private readonly TagService _tagService;
        private readonly DocService _docService;
        private readonly TagMoveService _tagMoveService;
        private readonly DocCompareTicketService _docCompareTicketService;
        private readonly IHubContext<ChangeHub> _changeHub;

        public HomeController(ILogger<HomeController> logger, 
            IOptions<MicroDocOptions> microDocOptions, DomainOptions domainOptions,
            DocChangeService docChangeService, TagService tagService, DocService docService, TagMoveService tagMoveService,
            DocCompareTicketService docCompareTicketService,
            IHubContext<ChangeHub> changeHub)
        {
            _logger = logger;
            _microDocOptions = microDocOptions;
            _domainOptions = domainOptions;
            _docChangeService = docChangeService;
            _tagService = tagService;
            _docService = docService;
            _tagMoveService = tagMoveService;
            _docCompareTicketService = docCompareTicketService;
            _changeHub = changeHub;
        }

        private string ClientUID => HttpContext.Items["ClientUID"]?.ToString();

        #region TagTree

        [Authorize]
        public IActionResult TagTree(string clientId, string domain, string selectedTag)
        {
            if (!User.IsInRole(_domainOptions, "r", domain))
                return Forbid();

            selectedTag = selectedTag ?? string.Empty;

            if (!IsValidDomain(domain) || !IsValidTagId(selectedTag))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            var model = LoggingHelper.Execute(_logger, nameof(TagTree), new { clientId, domain, selectedTag }, () =>
                new TagTreeViewModel
                {
                    Id = clientId,
                    Domain = _domainOptions.Find(domain),
                    SelectedTag = selectedTag,
                    Nodes = _tagService.GetTagTree(domain),
                });

            return PartialView("_TagTree", model);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> NewTag(string domain, string selectedTag, string newTagName)
        {
            if (!User.IsInRole(_domainOptions, "w", domain))
                return Forbid();

            selectedTag = selectedTag ?? string.Empty;

            if (!IsValidDomain(domain) || !IsValidTagId(selectedTag) || !IsValidTagName(newTagName))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            string newTag = null;

            var status = LoggingHelper.Execute(_logger, nameof(NewTag), new { domain, selectedTag, newTagName }, () =>
                _tagService.NewTag(domain, selectedTag, newTagName, out newTag));

            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            var result = new
            {
                ClientUID,
                newTag,
                changes = new[] { new { op = nameof(NewTag), domain, selectedTag, newTagName, newTag } },
            };

            await _changeHub.Clients.All.SendAsync("Changes", result);

            return Json(result);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> RenameTag(string domain, string selectedTag, string newTagName)
        {
            if (!User.IsInRole(_domainOptions, "w", domain))
                return Forbid();

            selectedTag = selectedTag ?? string.Empty;

            if (!IsValidDomain(domain) || !IsValidTagId(selectedTag) || !IsValidTagName(newTagName))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            string parentTag = null;
            string newTag = null;

            var status = LoggingHelper.Execute(_logger, nameof(NewTag), new { domain, selectedTag, newTagName }, () =>
                _tagService.RenameTag(domain, selectedTag, newTagName, out parentTag, out newTag));

            if (status != ErrorCode.Ok)
                return Error(status);

            var result = new
            {
                ClientUID,
                newTag,
                changes = new[] { new { op = nameof(RenameTag), domain, selectedTag, newTagName, parentTag, newTag } },
            };

            await _changeHub.Clients.All.SendAsync("Changes", result);

            return Json(result);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> MoveTag(string domain, string selectedTag, string targetTag)
        {
            if (!User.IsInRole(_domainOptions, "w", domain))
                return Forbid();

            selectedTag = selectedTag ?? string.Empty;
            targetTag = targetTag ?? string.Empty;

            if (!IsValidDomain(domain) || !IsValidTagId(selectedTag) || !IsValidTagId(targetTag))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            string parentTag = null;
            string newTag = null;

            var status = LoggingHelper.Execute(_logger, nameof(MoveTag), new { domain, selectedTag, targetTag }, () =>
                _tagService.MoveTag(domain, selectedTag, targetTag, out parentTag, out newTag));

            if (status != ErrorCode.Ok)
                return Error(status);

            var result = new
            {
                ClientUID,
                newTag,
                changes = new[] { new { op = nameof(MoveTag), domain, selectedTag, targetTag, parentTag, newTag } },
            };

            await _changeHub.Clients.All.SendAsync("Changes", result);

            return Json(result);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> DeleteTag(string domain, string selectedTag)
        {
            if (!User.IsInRole(_domainOptions, "w", domain))
                return Forbid();

            selectedTag = selectedTag ?? string.Empty;

            if (!IsValidDomain(domain) || !IsValidTagId(selectedTag))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            string parentTag = null;

            var status = LoggingHelper.Execute(_logger, nameof(DeleteTag), new { domain, selectedTag }, () =>
            {
                if (string.IsNullOrEmpty(selectedTag))
                    return ErrorCode.RootTag;

                if (_docService.GetDocuments(domain, selectedTag).Any())
                    return ErrorCode.NestedDocumentsExists;

                return _tagService.DeleteTag(domain, selectedTag, out parentTag);
            });

            if (status != ErrorCode.Ok)
                return Error(status);

            var result = new
            {
                ClientUID,
                changes = new[] { new { op = nameof(DeleteTag), domain, selectedTag, parentTag } },
            };
            
            await _changeHub.Clients.All.SendAsync("Changes", result);

            return Json(result);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> SwapTags(string domain, string parentTag, string tagName, string targetTagName)
        {
            if (!User.IsInRole(_domainOptions, "w", domain))
                return Forbid();

            parentTag = parentTag ?? string.Empty;

            if (!IsValidDomain(domain) || !IsValidTagId(parentTag) || !IsValidTagName(tagName) || !IsValidTagName(targetTagName))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            var status = LoggingHelper.Execute(_logger, nameof(SwapTags), new { domain, parentTag, tagName, targetTagName }, () =>
                _tagService.SwapTags(domain, parentTag, tagName, targetTagName));

            if (status != ErrorCode.Ok)
                return Error(status);

            var result = new
            {
                ClientUID,
                changes = new[] { new { op = nameof(SwapTags), domain, parentTag, tagName, targetTagName } },
            };

            await _changeHub.Clients.All.SendAsync("Changes", result);

            return Json(result);
        }

        #endregion

        #region DocMatrix/Explorer

        [Authorize]
        public IActionResult DocMatrix(string clientId, string domain, string selectedTag, bool loadDeepLevels = false)
        {
            if (!User.IsInRole(_domainOptions, "r", domain))
                return Forbid();

            selectedTag = selectedTag ?? string.Empty;

            if (!IsValidDomain(domain) || !IsValidTagId(selectedTag))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            var model = LoggingHelper.Execute(_logger, nameof(DocMatrix), new { clientId, domain, selectedTag, loadDeepLevels }, () =>
                new DocMatrixViewModel
                {
                    Id = clientId,
                    Domain = _domainOptions.Find(domain),
                    SelectedTag = selectedTag,
                    LoadDeepLevels = loadDeepLevels,
                    Rows = _docService.GetTagWithDocuments(domain, loadDeepLevels ? string.Empty : selectedTag, loadDeepLevels)
                });

            return PartialView("_DocMatrix", model);
        }

        [Authorize]
        public IActionResult Explorer(string clientId, string domain, string selectedTag, bool loadDeepLevels = false)
        {
            if (!User.IsInRole(_domainOptions, "r", domain))
                return Forbid();

            selectedTag = selectedTag ?? string.Empty;

            if (!IsValidDomain(domain) || !IsValidTagId(selectedTag))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            var model = LoggingHelper.Execute(_logger, nameof(Explorer), new { clientId, domain, selectedTag, loadDeepLevels }, () =>
                new ExplorerViewModel
                {
                    Id = clientId,
                    Domain = _domainOptions.Find(domain),
                    SelectedTag = selectedTag,
                    TagTree = {
                        Nodes = _tagService.GetTagTree(domain),
                    },
                    DocMatrix = {
                        LoadDeepLevels = loadDeepLevels,
                        Rows = _docService.GetTagWithDocuments(domain, loadDeepLevels ? string.Empty : selectedTag, loadDeepLevels)
                    },
                    TemplateDoc = {
                        Mode = "view",
                        Doc = new DocNode { }
                    }
                });

            return PartialView("_Explorer", model);
        }

        #endregion

        #region Document

        [Authorize]
        public IActionResult LoadDocument(string domain, string documentId) 
        {
            if (!User.IsInRole(_domainOptions, "r", domain, documentId))
                return Forbid();

            if (!IsValidDomain(domain) || !IsValidDocumentId(documentId))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            DocNode doc = null;

            var status = LoggingHelper.Execute(_logger, nameof(LoadDocument), new { domain, documentId }, () =>
            {
                doc = _docService.LoadDocument(domain, documentId);

                // try resolve documentId over TagMoveService
                if (doc == null && _domainOptions.Find(domain).TrackTagMoves)
                {
                    var movedDocumentId = _tagMoveService.ResolveDocument(domain, documentId);

                    if (!string.IsNullOrEmpty(movedDocumentId))
                        doc = _docService.LoadDocument(domain, movedDocumentId);
                }

                if (doc == null)
                    return ErrorCode.DocumentNotFound;

                return ErrorCode.Ok;
            });

            if (status != ErrorCode.Ok)
                return Error(status);

            return Json(doc);
        }
        
        [HttpPost]
        [Authorize]
        public async Task<IActionResult> SaveDocument(string domain, string documentId, int version, string content, bool determineLastVersion = false)
        {
            if (!User.IsInRole(_domainOptions, "w", domain, documentId))
                return Forbid();

            content = content ?? string.Empty;

            if (!IsValidDomain(domain) || !IsValidDocumentId(documentId))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            if (determineLastVersion)           // try determine last version for new Misc document
            {
                int? lastVersion = _docChangeService.GetDocumentVersionNullable(domain, documentId);
                if (lastVersion.HasValue)
                    version = lastVersion.Value;
            }

            var status = LoggingHelper.Execute(_logger, nameof(SaveDocument), new { domain, documentId, version }, () =>
                _docService.SaveDocument(domain, documentId, version + 1, content));
            
            if (status != ErrorCode.Ok)
                return Error(status);

            var html = new Markup(_domainOptions, _docService, domain, documentId).ToHtml(content);

            var result = new
            {
                ClientUID,
                changes = new[] { new { op = nameof(SaveDocument), domain, documentId, originalVersion = version, version = version + 1, content, html } },
            };

            await _changeHub.Clients.All.SendAsync("Changes", result);

            return Json(result);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> DeleteDocument(string domain, string documentId, int version)
        {
            if (!User.IsInRole(_domainOptions, "w", domain, documentId))
                return Forbid();

            if (!IsValidDomain(domain) || !IsValidDocumentId(documentId))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            var status = LoggingHelper.Execute(_logger, nameof(DeleteDocument), new { domain, documentId, version }, () =>
                _docService.DeleteDocument(domain, documentId, version + 1));

            if (status != ErrorCode.Ok)
                return Error(status);

            var result = new
            {
                ClientUID,
                changes = new[] { new { op = nameof(DeleteDocument), domain, documentId, originalVersion = version, version = version + 1 } },
            };

            await _changeHub.Clients.All.SendAsync("Changes", result);

            return Json(result);
        }

        #endregion

        #region Document Changes

        [Authorize]
        public IActionResult LoadDocumentChanges(string domain, string documentId)
        {
            if (!User.IsInRole(_domainOptions, "r", domain, documentId))
                return Forbid();

            if (!IsValidDomain(domain) || !IsValidDocumentId(documentId))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            DocNode doc = null;

            var status = LoggingHelper.Execute(_logger, nameof(LoadDocumentChanges), new { domain, documentId }, () =>
            {
                doc = _docService.LoadDocumentChanges(domain, documentId);

                if (doc == null)
                    return ErrorCode.DocumentNotFound;

                return ErrorCode.Ok;
            });

            if (status != ErrorCode.Ok)
                return Error(status);

            return Json(doc);
        }

        [Authorize]
        public IActionResult LoadDocumentVersion(string domain, string documentId, int version)
        {
            if (!User.IsInRole(_domainOptions, "r", domain, documentId))
                return Forbid();

            if (!IsValidDomain(domain) || !IsValidDocumentId(documentId))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            DocNode doc = null;

            var status = LoggingHelper.Execute(_logger, nameof(LoadDocumentVersion), new { domain, documentId, version }, () =>
            {
                doc = _docService.LoadDocumentVersion(domain, documentId, version);

                if (doc == null)
                    return ErrorCode.DocumentNotFound;

                return ErrorCode.Ok;
            });

            if (status != ErrorCode.Ok)
                return Error(status);

            return Json(doc);
        }

        [HttpPost]
        public async Task<IActionResult> CreateDocCompareTicket(string domain, string documentId, string oldContent, string newContent)
        {
            if (!User.IsInRole(_domainOptions, "r", domain, documentId))
                return Forbid();

            if (!IsValidDomain(domain) || !IsValidDocumentId(documentId))
                return Error(ErrorCode.InvalidParameters);

            var status = LoggingHelper.Execute(_logger, nameof(CreateDocCompareTicket), new { domain, documentId }, () =>
            {
                return ErrorCode.Ok;
            });

            string ticket = await _docCompareTicketService.CreateAsync(domain, oldContent, newContent);

            return Json(new { ticket });
        }

        [HttpPost]
        public async Task<IActionResult> CreateDocCompareTicketVersions(string domain, string documentId, int version1, int version2)
        {
            if (!User.IsInRole(_domainOptions, "r", domain, documentId))
                return Forbid();

            if (!IsValidDomain(domain) || !IsValidDocumentId(documentId))
                return Error(ErrorCode.InvalidParameters);

            DocNode doc1 = null;
            DocNode doc2 = null;
            var status = LoggingHelper.Execute(_logger, nameof(CreateDocCompareTicketVersions), new { domain, documentId, version1, version2 }, () =>
            {
                doc1 = _docService.LoadDocumentVersion(domain, documentId, version1);

                if (doc1 == null)
                    return ErrorCode.DocumentNotFound;

                doc2 = _docService.LoadDocumentVersion(domain, documentId, version2);

                if (doc2 == null)
                    return ErrorCode.DocumentNotFound;

                return ErrorCode.Ok;
            });

            if (status != ErrorCode.Ok)
                return Error(status);

            string ticket = await _docCompareTicketService.CreateAsync(domain, doc1.Content, doc2.Content);

            return Json(new { ticket });
        }

        public async Task<IActionResult> DownloadDocCompareTicket(string domain, string ticket)
        {
            if (!_docCompareTicketService.ValidateTicket(ticket))
                return Error(ErrorCode.InvalidParameters);

            var content = await _docCompareTicketService.DownloadAsync(domain, ticket);

            if (content == null) 
                return Error(ErrorCode.NotFound);

            return File(content, "application/zip", "compare.zip");
        }

        #endregion

        #region Images

        private const int MaxThumbDimension = 300;

        [Authorize]
        public async Task<IActionResult> Image(string domain, string documentId, string imageName, int? thumbDimension = null)
        {
            if (!User.IsInRole(_domainOptions, "r", domain, documentId))
                return Forbid();

            if (!IsValidDomain(domain) || !IsValidDocumentId(documentId) || !IsValidImageName(Path.GetFileNameWithoutExtension(imageName)))
                return Error(ErrorCode.InvalidParameters);

            if (thumbDimension.HasValue && thumbDimension.Value > MaxThumbDimension)
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            string filePath = null;

            var status = LoggingHelper.Execute(_logger, nameof(Image), new { domain, documentId, imageName }, () =>
            {
                filePath = _docService.GetImageFilePath(domain, documentId, imageName);

                if (!System.IO.File.Exists(filePath))
                    return ErrorCode.ImageNotFound;

                return ErrorCode.Ok;
            });

            if (status != ErrorCode.Ok)
                return Error(status);

            var extension = Path.GetExtension(filePath).ToLowerInvariant();
            var contentType = extension switch
            {
                ".jpg" or ".jpeg" => "image/jpeg",
                ".png" => "image/png",
                ".webp" => "image/webp",
                ".gif" => "image/gif",
                ".svg" => "image/svg+xml",
                ".puml" => "image/svg+xml",
                _ => "application/octet-stream"
            };

            if (extension == ".puml") {
                string javaHome = Environment.GetEnvironmentVariable("JAVA_HOME")
                    ?? throw new Exception("JAVA_HOME is not configured");

                string javaPath = Path.Combine(javaHome, "bin", "java.exe");
                string jarPath = Path.Combine(AppContext.BaseDirectory, "plantuml.jar");

                var startInfo = new ProcessStartInfo
                {
                    FileName = javaPath,
                    Arguments = $"-jar \"{jarPath}\" -tsvg \"{filePath}\"",
                    RedirectStandardOutput = true,
                    RedirectStandardError = true,
                    UseShellExecute = false,
                    CreateNoWindow = true
                };

                using var process = Process.Start(startInfo);

                string error = await process.StandardError.ReadToEndAsync();

                await process.WaitForExitAsync();

                if (process.ExitCode != 0)
                {
                    _logger.LogError("plantuml.jar error: " + error);
                    return Error(ErrorCode.Exception);
                }

                string svgPath = Path.ChangeExtension(filePath, ".svg");

                Response.Headers.CacheControl = "public, max-age=31536000, immutable";

                return PhysicalFile(svgPath, "image/svg+xml");
            }

            Response.Headers.CacheControl = "public, max-age=31536000, immutable";

            if (thumbDimension.HasValue)
            {
                var bytes = ImageHelper.ThumbnailPng(filePath, thumbDimension.Value);
                return File(bytes, "image/png");
            }

            return PhysicalFile(filePath, contentType);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> UploadImage(string domain, string documentId, string imageName, IFormFile image)
        {
            if (!User.IsInRole(_domainOptions, "w", domain))
                return Forbid();

            if (!IsValidDomain(domain) || !IsValidDocumentId(documentId) || !IsValidImageName(Path.GetFileNameWithoutExtension(imageName)))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            var status = await LoggingHelper.Execute(_logger, nameof(UploadImage), new { domain, documentId, imageName }, async () =>
            {
                string filePath = _docService.GetImageFilePath(domain, documentId, imageName);
                string folder = Path.GetDirectoryName(filePath);
                if (!Directory.Exists(folder))
                    return ErrorCode.TagNotFound;

                await using var stream = System.IO.File.Create(filePath);
                await image.CopyToAsync(stream);
                
                return ErrorCode.Ok;
            });

            if (status != ErrorCode.Ok)
                return Error(status);

            return Ok();
        }

        #endregion

        #region Domain (Background/Options)

        [Authorize]
        public IActionResult Background(string domain) 
        {
            if (!User.IsInRole(_domainOptions, "r", domain))
                return Forbid();

            if (!IsValidDomain(domain))
                return Error(ErrorCode.InvalidParameters);

            var statusDomain = _tagService.ValidateDomainDirectory(domain);
            if (statusDomain != ErrorCode.Ok)
                return Error(statusDomain);

            string filePath = null;

            var status = LoggingHelper.Execute(_logger, nameof(Background), new { domain }, () =>
            {
                var options = _domainOptions.Find(domain);

                if (string.IsNullOrEmpty(options.Background))
                    return ErrorCode.ImageNotFound;

                filePath = _docService.TranslatePathToDocumentId(domain, options.Background);

                if (!System.IO.File.Exists(filePath))
                    return ErrorCode.ImageNotFound;

                return ErrorCode.Ok;
            });

            if (status != ErrorCode.Ok)
                return Error(status);

            var contentType = Path.GetExtension(filePath).ToLowerInvariant() switch
            {
                ".jpg" or ".jpeg" => "image/jpeg",
                ".png" => "image/png",
                ".webp" => "image/webp",
                ".gif" => "image/gif",
                ".svg" => "image/svg+xml",
                _ => "application/octet-stream"
            };

            Response.Headers.CacheControl = "public, max-age=31536000, immutable";

            return PhysicalFile(filePath, contentType);
        }

        [Authorize(Roles = "a")]
        public IActionResult LoadDomainOptions() 
        {
            var yaml = LoggingHelper.Execute(_logger, nameof(LoadDomainOptions), new { }, () =>
                DomainOptionsLoader.LoadOptionsAsText(_microDocOptions.Value.DomainOptions));

            return Content(yaml);
        }

        [HttpPost]
        [Authorize(Roles = "a")]
        public async Task<IActionResult> SaveDomainOptions(string yaml)
        {
            Dictionary<string, string> domainBackgroundVersions = null;
            string[] missingDomains = null;

            var status = LoggingHelper.Execute(_logger, nameof(SaveDomainOptions), new { yaml }, () =>
            {
                var status = DomainOptionsLoader.ValidateOptions(yaml, out var domainOptions);
                if (status != ErrorCode.Ok)
                    return status;

                DomainOptionsLoader.SaveOptionsToFile(_microDocOptions.Value.DomainOptions, yaml);

                missingDomains = _domainOptions.Domains.Select(d => d.Name)
                    .Except(domainOptions.Domains.Select(d => d.Name), StringComparer.OrdinalIgnoreCase)
                    .ToArray();

                // Update singleton in container
                _domainOptions.Domains = domainOptions.Domains;
                _domainOptions.Users = domainOptions.Users;

                _docService.UpdateDomainBackgroundVersions();

                domainBackgroundVersions = _domainOptions.Domains.ToDictionary(o => o.Name, o => o.BackgroundVersion);

                return ErrorCode.Ok;
            });

            if (status != ErrorCode.Ok)
                return Error(status);

            string[] domains = _domainOptions.Domains.Select(d => d.Name).ToArray();

            var result = new
            {
                ClientUID,
                changes = new[] { new { op = nameof(SaveDomainOptions), domainBackgroundVersions, missingDomains, domains } },
            };

            await _changeHub.Clients.All.SendAsync("Changes", result);

            return Json(result);
        }

        #endregion

        private IActionResult Error(ErrorCode code) => NotFound($"{code}");


        #region Misc
        public IActionResult Index()
        {
            return View();
        }

        public IActionResult LandingPage()
        {
            ViewData["domain"] = "--landing--page--";
            return View("Index");
        }

        [HttpGet("/{domain:regex(^(?i:((?!Home$).)+)$)}")]
        public IActionResult Domain(string domain)
        {
            ViewData["domain"] = domain;
            return View("Index");
        }

        [HttpGet("/{domain:regex(^(?i:((?!Home$).)+)$)}/{**documentId}")]
        public IActionResult Document(string domain, string documentId)
        {
            ViewData["domain"] = domain;
            ViewData["documentId"] = documentId;
            return View("Index");
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
        #endregion

        #region Security

        [HttpPost]
        public async Task<IActionResult> SimpleLogin(string email)
        {
            if (!_domainOptions.SimpleLogin)
                return Error(ErrorCode.SimpleLoginNotSupported);

            if (!IPAddress.IsLoopback(HttpContext.Connection.RemoteIpAddress))
                return Error(ErrorCode.SimpleLoginNotAllowed);

            if (string.IsNullOrWhiteSpace(email))
                return Error(ErrorCode.SimpleLoginEmptyEmail);

            // Find user or *
            var user = _domainOptions.Users.FirstOrDefault(u => string.Equals(u.Email, email, StringComparison.OrdinalIgnoreCase))
                ?? _domainOptions.Users.FirstOrDefault(u => u.Email == "*");

            if (user == null)
                return Error(ErrorCode.SimpleLoginUnknownEmail);

            // sign-in user
            var claims = new[]
            {
                new Claim(ClaimTypes.Name, email),
                new Claim(ClaimTypes.Email, email),
            };

            var identity = new ClaimsIdentity(
                claims,
                CookieAuthenticationDefaults.AuthenticationScheme);

            await HttpContext.SignInAsync(
                CookieAuthenticationDefaults.AuthenticationScheme,
                new ClaimsPrincipal(identity));

            return Ok(new { success = true });
        }

        public IActionResult Login()
        {
            return Challenge(new AuthenticationProperties { RedirectUri = "/" },
                GoogleDefaults.AuthenticationScheme);
        }

        public IActionResult Logout()
        {
            return SignOut(new AuthenticationProperties { RedirectUri = "/" },
                CookieAuthenticationDefaults.AuthenticationScheme);
        }

        #endregion
    }
}
