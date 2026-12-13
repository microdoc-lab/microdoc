namespace MicroDoc.Services
{
    public class DocChangeService
    {
        public const string LogFolderName = ".log";

        private readonly DomainOptions _domainOptions;
        private readonly ICurrentUser _currentUser;

        public DocChangeService(DomainOptions domainOptions, ICurrentUser currentUser)
        {
            _domainOptions = domainOptions;
            _currentUser = currentUser;
        }

        public void WriteDocChanges(string domain, string documentId, string content)
        {
            var options = _domainOptions.Find(domain);
            if (!options.TrackDocChanges)
                return;

            var path = Path.Combine(options.RootFolder, Path.GetDirectoryName(documentId));
            var document = Path.GetFileNameWithoutExtension(documentId);
            string logFolder = Path.Combine(path, LogFolderName);

            if (!Directory.Exists(logFolder))
                Directory.CreateDirectory(logFolder);


            var records = GetLogRecords(domain, documentId);
            var version = records.Select(r => r.Version).FirstOrDefault();

            string logPath = Path.Combine(logFolder, $"{document} #{(version + 1)} (by {_currentUser.Email}).log");
            File.WriteAllText(logPath, content);
        }

        public IEnumerable<DocChange> GetLogRecords(string domain, string documentId)
        {
            var options = _domainOptions.Find(domain);
            var path = Path.Combine(options.RootFolder, Path.GetDirectoryName(documentId));
            var document = Path.GetFileNameWithoutExtension(documentId);
            string logFolder = Path.Combine(path, LogFolderName);

            var prefix = $"{document} #";

            return Directory.EnumerateFiles(logFolder, $"{prefix}*.log")
                .Select(path =>
                {
                    var name = Path.GetFileNameWithoutExtension(path);
                    var parts = name[prefix.Length..].Split(" (by ", 2);

                    if (parts.Length != 2 ||
                        !int.TryParse(parts[0], out var version))
                        return null;

                    var author = parts[1].TrimEnd(')');

                    return new DocChange
                    {
                        LastWriteTime = File.GetLastWriteTime(path),
                        Version = version,
                        Author = author
                    };
                })
                .Where(record => record != null)
                .OrderByDescending(record => record.Version)
                .ToList();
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
