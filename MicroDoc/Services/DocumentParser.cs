using System.Text.RegularExpressions;

namespace MicroDoc.Services
{
    public static class DocumentParser
    {
        public static bool IsValidDomain(string domain)
        {
            if (domain == null)
                return false;

            return Regex.IsMatch(domain, @"^[\p{L}\p{N}_\-\.]+$");
        }

        public static bool IsValidTagName(string name)
        {
            if (name == null)
                return false;

            return Regex.IsMatch(name, @"^[\p{L}\p{N}_\- ]+$");
        }

        public static bool IsValidTagId(string tagId)
        {
            if (tagId == null)
                return false;

            if (tagId.Trim() == "")   // root tag
                return true;

            return tagId.Split('/').All(IsValidTagName);
        }

        public static bool IsValidDocumentName(string name)
        {
            if (name == null)
                return false;

            return Regex.IsMatch(name, @"^[\p{L}\p{N}_\- ]+$");
        }

        public static bool IsValidImageName(string name)
        {
            if (name == null)
                return false;

            return Regex.IsMatch(name, @"^[\p{L}\p{N}_\- ]+$");
        }

        public static bool IsValidDocumentId(string documentId)
        {
            if (documentId == null)
                return false;

            var parts = documentId.Split('/');
            return parts.Any() 
                && parts[..^1].All(IsValidTagName) 
                && IsValidDocumentName(Path.GetFileNameWithoutExtension(parts.Last()));
        }

        public static ErrorCode TryParseDocumentPath(string path, out string[] tags, out string name)
        {
            var parsedTags = new List<string>();
            int position = 0;

            while (position < path.Length && path[position] == '[')
            {
                int end = path.IndexOf(']', position + 1);

                if (end < 0 || end == position + 1)
                {
                    tags = [];
                    name = path;
                    return ErrorCode.TagNotClosed;
                }

                parsedTags.Add(path[(position + 1)..end]);
                position = end + 1;

                while (position < path.Length && path[position] == ' ')
                    position++;
            }

            tags = parsedTags.ToArray();
            name = path[position..];

            return ErrorCode.Ok;
        }

        public static ErrorCode TryParseImagePath(string text, out string[] tags, out string document, out string imageName)
        {
            // Embeded case: imageName.png
            document = null;
            imageName = text;

            var status = TryParseDocumentPath(text, out tags, out var parsedName);

            // Full case: [tag1] [tag2] document+imageName.png
            if (tags.Any())
            {
                var parts = parsedName.Split('+');
                if (parts.Length != 2)
                    return ErrorCode.InvalidImageName;

                document = parts[0];
                imageName = parts[1];
            }
            else 
            {
                var parts = parsedName.Split('+');

                if (parts.Length > 2)
                    return ErrorCode.InvalidImageName;

                // Local case: document+imageName.png
                if (parts.Length == 2) {
                    document = parts[0];
                    imageName = parts[1];
                }
            }

            return ErrorCode.Ok;
        }

        private static readonly string[] LinkExtensions =
        [
            ".txt",
        ];

        private static readonly string LinkNamePattern = @"[\p{L}\p{N}_\- ]+";

        private static readonly Regex LinkRegex = new(
            $@"\G/link:\s*(?<tags>(?:\[{LinkNamePattern}\]\s*)*)"
            + $@"(?<name>{LinkNamePattern})"
            + $@"(?<extension>(?:{string.Join("|", LinkExtensions.Select(Regex.Escape))}))"
            + @"(?:\.#(?<version>\d+))?"
            + @"(?=$|[\s,;:!?)\]]|\.(?=$|[\s,;:!?)\]]))",
            RegexOptions.IgnoreCase | RegexOptions.Compiled);

        public static bool TryParseLinkInText(
            string text,
            int startIndex,
            out int length,
            out string[] tags,
            out string name,
            out string extension,
            out int? version)
        {
            length = 0;
            tags = [];
            name = "";
            extension = "";
            version = null;

            Match match = LinkRegex.Match(text, startIndex);

            if (!match.Success)
                return false;

            tags = Regex.Matches(match.Groups["tags"].Value, @"\[([^\]]+)\]")
                .Select(m => m.Groups[1].Value)
                .ToArray();

            name = match.Groups["name"].Value.TrimEnd();
            extension = match.Groups["extension"].Value.TrimEnd();

            if (match.Groups["version"].Success)
                version = int.Parse(match.Groups["version"].Value);

            length = match.Length;
            return true;
        }

        public static (string parentId, string name) SplitId(string tagId)
        {
            if (string.IsNullOrEmpty(tagId))
                return ("", "");
            
            string[] parts = (tagId ?? "").Split('/');
            string parentId = string.Join("/", parts[..^1]);
            string name = parts.Last();
            return (parentId, name);
        }

        public static string GetDocumentId(string path)
        {
            var status = TryParseDocumentPath(path, out var tags, out var name);
            if (status != ErrorCode.Ok)
                return null;

            var documentId = GetDocumentId(tags, name);
            return documentId;
        }

        public static string GetDocumentId(string tagId, string document)
        {
            return !string.IsNullOrEmpty(tagId) ? tagId + "/" + document : document;
        }

        public static string GetDocumentId(string[] tags, string document)
        {
            return tags.Length > 0 ? string.Join("/", tags) + "/" + document : document;
        }

        public static string GetDocumentPath(string[] tags, string document)
        {
            return tags.Length > 0 ? string.Join(" ", tags.Select(t => $"[{t}]")) + " " + document : document;
        }

        public static string GetDocumentPath(string documentId)
        {
            string[] tags = documentId.Split('/');
            string document = tags.Last();
            tags = tags.Take(tags.Length - 1).ToArray();
            return GetDocumentPath(tags, document);
        }

        public static string GetTagPath(string tag)
        {
            return tag.Length > 0 ? string.Join(" ", tag.Split('/').Select(t => $"[{t}]")) : string.Empty;
        }

        public static string GetImagePath(string documentId, string imageName)
        {
            var parts = documentId.Split('/');
            string document = Path.GetFileNameWithoutExtension(documentId);
            string tags = string.Join(" ", parts[..^1].Select(t => $"[{t}]"));
            return tags.Length > 0 ? tags + " " + document + "+" + imageName : document + "+" + imageName;
        }

        public static string GetImageId(string documentId, string imageName)
        {
            var (parentId, name) = SplitId(documentId);
            string document = Path.GetFileNameWithoutExtension(name);
            string imageId = GetDocumentId(parentId, document + "+" + imageName);
            return imageId;
        }
    }
}
