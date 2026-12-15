namespace MicroDoc.Services
{
    public class DocChangeService
    {
        public const string LogFolderName = ".log";
        public const string ChangeFileExtension = ".log";

        private readonly DomainOptions _domainOptions;
        private readonly ICurrentUser _currentUser;

        public DocChangeService(DomainOptions domainOptions, ICurrentUser currentUser)
        {
            _domainOptions = domainOptions;
            _currentUser = currentUser;
        }

        public void WriteDocumentChanges(string domain, string documentId, int version, string content)
        {
            var options = _domainOptions.Find(domain);
            if (!options.TrackDocChanges)
                return;

            string tag = Path.GetDirectoryName(documentId);
            var logFolder = Path.Combine(options.RootFolder, tag, LogFolderName);
            var document = Path.GetFileName(documentId);

            if (!Directory.Exists(logFolder))
                Directory.CreateDirectory(logFolder);

            var records = LoadDocumentChanges(domain, documentId);

            string logPath = Path.Combine(logFolder, $"{document} #{version} (by {_currentUser.Email}){ChangeFileExtension}");
            File.WriteAllText(logPath, content);
        }

        public IEnumerable<DocChange> LoadDocumentChanges(string domain, string documentId)
        {
            var options = _domainOptions.Find(domain);
            if (!options.TrackDocChanges)
                return Array.Empty<DocChange>();

            string tag = Path.GetDirectoryName(documentId);
            var logFolder = Path.Combine(options.RootFolder, tag, LogFolderName);

            if (!Directory.Exists(logFolder))
                return Array.Empty<DocChange>();

            var document = Path.GetFileName(documentId);

            return Directory.EnumerateFiles(logFolder, $"{document} #*{ChangeFileExtension}")
                .Select(ParseDocChange)
                .Where(record => record != null)
                .OrderByDescending(record => record.Version)
                .ToList();
        }

        public string LoadDocumentVersion(string domain, string documentId, int version)
        {
            var options = _domainOptions.Find(domain);
            if (!options.TrackDocChanges)
                return string.Empty;

            string tag = Path.GetDirectoryName(documentId);
            var logFolder = Path.Combine(options.RootFolder, tag, LogFolderName);

            if (!Directory.Exists(logFolder))
                return string.Empty;

            var document = Path.GetFileName(documentId);

            var filePath = Directory.EnumerateFiles(logFolder, $"{document} #{version} *")
                .FirstOrDefault();
            
            if (filePath == null)
                return string.Empty;

            string content = File.ReadAllText(filePath);
            return content;
        }

        public int GetDocumentVersion(string domain, string documentId)
        {
            var records = LoadDocumentChanges(domain, documentId);
            return records.Select(r => r.Version).FirstOrDefault();
        }

        public int? GetDocumentVersionNullable(string domain, string documentId)
        {
            var records = LoadDocumentChanges(domain, documentId);
            return records.Select(r => (int?)r.Version).FirstOrDefault();
        }

        private static DocChange ParseDocChange(string path)
        {
            var name = Path.GetFileNameWithoutExtension(path);
            int index= name.IndexOf(" #");
            if (index < 0)
                return null;

            var document = name[..index];

            var parts = name[(index + " #".Length)..].Split(" (by ", 2);

            if (parts.Length != 2 ||
                !int.TryParse(parts[0], out var version))
                return null;

            var author = parts[1].TrimEnd(')');

            return new DocChange
            {
                Document = document,
                LastWriteTime = File.GetLastWriteTime(path),
                Version = version,
                Author = author
            };
        }

        public void DeleteLogRecords(string domain, string tag)
        {
            var options = _domainOptions.Find(domain);
            string logFolder = Path.Combine(options.RootFolder, tag, LogFolderName);
            if (!Directory.Exists(logFolder))
                return;

            // remove log files
            foreach (var file in Directory.GetFiles(logFolder))
                File.Delete(file);

            // remove log folder
            Directory.Delete(logFolder);
        }
    }
}
