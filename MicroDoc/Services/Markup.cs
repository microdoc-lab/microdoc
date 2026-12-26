using System.Net;
using System.Text;

namespace MicroDoc.Services
{
    public partial class Markup
    {
        private readonly DocService _docService;
        private readonly DomainOptions _domainOptions;
        private readonly string _domain;
        private readonly string _documentId;

        public Markup(DomainOptions domainOptions, DocService docService, string domain, string documentId)
        {
            _domainOptions = domainOptions;
            _docService = docService;
            _domain = domain;
            _documentId = documentId;
        }

        private StringBuilder html;
        private int lineIndex;

        public string ToHtml(string text)
        {
            html = new StringBuilder();
            sectionStarted = false;
            paragraph = new StringBuilder();
            paragraphCallout = null;
            paragraphStart = -1;
            listLevel = -1;
            imageGalleryStarted = false;
            codeFence = new StringBuilder();
            codeFenceStarted = false;
            lineIndex = -1;

            var lines = text.Replace("\r\n", "\n").Split('\n')
                .Select(ReplaceText)
                .Select(WebUtility.HtmlEncode)
                .Select(ReplaceText2)
                .ToArray();

            foreach (var line in lines)
            {
                lineIndex++;

                var (headingLevel, heading) = TryParseHeading(line);
                if (headingLevel > 0)
                {
                    EndParagraph();
                    EndList();
                    EndTable();
                    EndImageGallery();
                    EndSection();
                    var formatted = FormatText(heading);
                    StartSection(headingLevel, formatted);
                    continue;
                }

                if (!codeFenceStarted && string.IsNullOrWhiteSpace(line))
                {
                    EndParagraph();
                    EndList();
                    EndTable();
                    EndImageGallery();
                    continue;
                }

                var (listLevel, listItem) = TryParseListItem(line);
                if (listLevel >= 0)
                {
                    EndParagraph();
                    EndTable();
                    EndImageGallery();
                    EnsureStartSection();
                    var formatted = FormatText(listItem);
                    StartListItem(listLevel, formatted);
                    continue;
                }

                var tableCells = ParseTableCells(line);
                if (tableCells.Length > 1) 
                {
                    EndParagraph();
                    EndList();
                    EndImageGallery();
                    EnsureStartSection();
                    var formatted = tableCells.Select(FormatText).ToArray();
                    StartTableRow(formatted, line);
                    continue;
                }

                var imageName = TryParseImage(line);
                if (imageName != null)
                {
                    EndParagraph();
                    EndList();
                    EndTable();
                    EnsureStartSection();

                    StartImage(imageName);
                    continue;
                }

                var fenceLanguage = TryParseCodeFence(line);
                if (fenceLanguage != null)
                {
                    EndParagraph();
                    EndList();
                    EndTable();
                    EndImageGallery();
                    EnsureStartSection();

                    StartCodeFence(fenceLanguage);
                    continue;
                }

                if (codeFenceStarted)
                {
                    StartCodeFence(line);
                }
                else
                {
                    EndList();
                    EndTable();
                    EndImageGallery();
                    EnsureStartSection();
                    var formatted = FormatText(line);
                    StartParagraph(formatted);
                }
            }

            lineIndex++;
            EndParagraph();
            EndList();
            EndTable();
            EndImageGallery();
            EndCodeFence();
            EndSection();

            return html.ToString();
        }
    }
}
