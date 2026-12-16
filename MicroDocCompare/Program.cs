using Microsoft.Extensions.Configuration;
using System.Diagnostics;
using System.IO.Compression;
using System.Web;
using System.Runtime.InteropServices;

var configuration = new ConfigurationBuilder()
    .SetBasePath(AppContext.BaseDirectory)
    .AddJsonFile("appsettings.json", optional: false)
    .Build();

string MergeExe = configuration["MicroDocCompare:MergeExe"]
    ?? throw new Exception("MergeExe is not configured.");

if (args.Length == 0 ||
    !Uri.TryCreate(args[0], UriKind.Absolute, out var uri) ||
    uri.Scheme != "microdoc-compare" ||
    uri.Host != "compare")
{
    ShowError("Invalid tool");
    return;
}

string serverUrl = HttpUtility.ParseQueryString(uri.Query)["serverUrl"];
string domain = HttpUtility.ParseQueryString(uri.Query)["domain"];
string ticket = HttpUtility.ParseQueryString(uri.Query)["ticket"];

if (ticket == null ||
    ticket.Length != 64 ||
    !ticket.All(Uri.IsHexDigit))
{
    ShowError("Invalid parameters");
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

    string downloadUrl = $"{serverUrl}/Home/DownloadDocCompareTicket?domain={Uri.EscapeDataString(domain)}&ticket={Uri.EscapeDataString(ticket)}";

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
    ShowError("Exception: " + ex.Message);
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

[DllImport("user32.dll", CharSet = CharSet.Unicode)]
static extern int MessageBox(
    IntPtr hWnd,
    string text,
    string caption,
    uint type);

static void ShowError(string message)
{
    MessageBox(
        IntPtr.Zero,
        message,
        "MicroDocCompare",
        0x10); // MB_ICONERROR
}