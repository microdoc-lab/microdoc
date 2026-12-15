using System.Text;

namespace MicroDoc.Services
{
    public partial class Markup
    {
        private string FormatLinks(string text)
        {
            var result = new StringBuilder();
            int position = 0;

            while (position < text.Length)
            {
                int start = text.IndexOf("/link:", position,
                    StringComparison.OrdinalIgnoreCase);

                if (start < 0)
                {
                    result.Append(text, position, text.Length - position);
                    break;
                }

                // Preserve the text before the link.
                result.Append(text, position, start - position);

                if (!DocumentParser.TryParseLinkInText(text, start,
                    out int length, out string[] tags, out string name, out string extension, out int? version))
                {
                    // Not a valid link: preserve its original text.
                    result.Append("/link:");
                    position = start + "/link:".Length;
                    continue;
                }

                string domain = _domain;
                string documentId = DocumentParser.GetDocumentId(tags, name + extension + (version != null ? $".#{version}" : ""));
                string documentPath = DocumentParser.GetDocumentPath(tags, name + extension + (version != null ? $".#{version}" : ""));

                // try determine domain from first tag
                if (tags.Any() && _domainOptions.Find(tags[0]) != null)
                {
                    domain = tags[0];
                    documentId = DocumentParser.GetDocumentId(tags.Skip(1).ToArray(), name);
                }

                result.Append($"<a data-document=\"{Path.GetFileName(name)}\" href=\"");
                result.Append($"/{System.Net.WebUtility.HtmlEncode(domain)}/");
                result.Append(System.Net.WebUtility.HtmlEncode(documentId));
                result.Append("\">");
                result.Append(System.Net.WebUtility.HtmlEncode(documentPath));
                result.Append("</a>");

                position = start + length;
            }

            return result.ToString();
        }
    }
}
