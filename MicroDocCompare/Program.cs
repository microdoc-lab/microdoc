
using System.Diagnostics;
using System.IO.Compression;
using System.Web;

const string ServerUrl = "https://localhost:7273";
const string MergeExe = @"C:\Program Files\TortoiseGit\bin\TortoiseGitMerge.exe";

if (args.Length == 0 ||
    !Uri.TryCreate(args[0], UriKind.Absolute, out var uri) ||
    uri.Scheme != "microdoc-compare" ||
    uri.Host != "compare")
{
    return;
}

string domain = HttpUtility.ParseQueryString(uri.Query)["domain"];
string ticket = HttpUtility.ParseQueryString(uri.Query)["ticket"];

if (ticket == null ||
    ticket.Length != 64 ||
    !ticket.All(Uri.IsHexDigit))
{
    return;
}

string tempDirectory = Path.Combine(
    Path.GetTempPath(),
    "MicroDocCompare",
    Guid.NewGuid().ToString("N"));

Directory.CreateDirectory(tempDirectory);

try
{
    using var http = new HttpClient();

    string downloadUrl = $"{ServerUrl}/Home/DownloadDocCompareTicket?domain={Uri.EscapeDataString(domain)}&ticket={Uri.EscapeDataString(ticket)}";

    using var response = await http.GetAsync(downloadUrl);

    response.EnsureSuccessStatusCode();

    await using var zipStream =
        await response.Content.ReadAsStreamAsync();

    using var archive = new ZipArchive(
        zipStream, ZipArchiveMode.Read);

    string oldFile = Path.Combine(tempDirectory, "old.txt");
    string newFile = Path.Combine(tempDirectory, "new.txt");

    ExtractEntry(archive, "old.txt", oldFile);
    ExtractEntry(archive, "new.txt", newFile);

    var start = new ProcessStartInfo
    {
        FileName = MergeExe
    };

    start.ArgumentList.Add("/base:" + oldFile);
    start.ArgumentList.Add("/mine:" + newFile);
    start.ArgumentList.Add("/basename:Old version");
    start.ArgumentList.Add("/minename:New version");
    start.ArgumentList.Add("/readonly");

    using var process = Process.Start(start)
        ?? throw new Exception("Cannot start TortoiseGitMerge.");

    // Keep temporary files while comparison is open.
    await process.WaitForExitAsync();
}
catch (Exception ex)
{
    Console.Error.WriteLine(ex);
}
finally
{
    try
    {
        Directory.Delete(tempDirectory, recursive: true);
    }
    catch
    {
        // Temporary files can be cleaned up later.
    }
}

static void ExtractEntry(
    ZipArchive archive,
    string name,
    string destination)
{
    var entry = archive.GetEntry(name)
        ?? throw new InvalidDataException(
            $"Missing archive entry: {name}");

    using var input = entry.Open();
    using var output = File.Create(destination);

    input.CopyTo(output);
}
