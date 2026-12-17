
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;

namespace MicroDoc.Services
{
    public class DocCompareTicketService
    {
        public const string TicketsFolderName = ".tickets";
        private readonly DomainOptions _domainOptions;

        public DocCompareTicketService(DomainOptions domainOptions)
        {
            _domainOptions = domainOptions;
        }

        public async Task<string> CreateAsync(string domain, string oldContent, string newContent)
        {
            string rootFolder = _domainOptions.Find(domain).RootFolder;
            string path = Path.Combine(rootFolder, TicketsFolderName);

            if (!Directory.Exists(path))
                Directory.CreateDirectory(path);

            // Random 256-bit ticket.
            string ticket = Convert.ToHexString(
                RandomNumberGenerator.GetBytes(32));

            string file = Path.Combine(path, ticket + ".zip");

            string tempFile = file + ".tmp";

            try
            {
                await using (var stream = new FileStream(
                    tempFile,
                    FileMode.CreateNew,
                    FileAccess.ReadWrite,
                    FileShare.None))
                {
                    using var archive = new ZipArchive(
                        stream,
                        ZipArchiveMode.Create,
                        leaveOpen: true);

                    await AddTextAsync(archive, "old.txt", oldContent);
                    await AddTextAsync(archive, "new.txt", newContent);
                }

                // Publish only a completely written archive.
                File.Move(tempFile, file);

                return ticket;
            }
            catch
            {
                if (File.Exists(tempFile))
                    File.Delete(tempFile);

                throw;
            }
        }

        public bool ValidateTicket(string ticket) =>
            // Validate ticket format (256-bit hexadecimal).
            ticket != null && ticket.Length == 64 && ticket.All(Uri.IsHexDigit);

        public async Task<byte[]> DownloadAsync(string domain, string ticket)
        {
            string rootFolder = _domainOptions.Find(domain).RootFolder;
            string path = Path.Combine(rootFolder, TicketsFolderName);

            string ticketPath = Path.Combine(path, ticket + ".zip");

            // Atomically claim the ticket.
            string claimedPath = path + ".used";

            try
            {
                File.Move(ticketPath, claimedPath);
            }
            catch (FileNotFoundException)
            {
                return null;
            }
            catch (IOException)
            {
                return null;
            }

            try
            {
                // Validate ticket age.
                if (DateTime.UtcNow - File.GetCreationTimeUtc(claimedPath) > TimeSpan.FromMinutes(2))
                    return null;

                return await File.ReadAllBytesAsync(claimedPath);
            }
            finally
            {
                File.Delete(claimedPath);
            }
        }

        private static async Task AddTextAsync(
            ZipArchive archive,
            string name,
            string content)
        {
            var entry = archive.CreateEntry(
                name,
                CompressionLevel.Optimal);

            await using var stream = entry.Open();

            await using var writer = new StreamWriter(
                stream,
                new UTF8Encoding(false));

            await writer.WriteAsync(content);
        }
    }
}