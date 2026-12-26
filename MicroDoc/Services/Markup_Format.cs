using System.Text.RegularExpressions;

namespace MicroDoc.Services
{
    public partial class Markup
    {
        private static string ReplaceText(string text)
        {
            text = Regex.Replace(text, @"(\s+)->(?=\s|$)", "$1→");
            text = Regex.Replace(text, @"(\s+)<-(?=\s|$)", "$1←");
            return text;
        }

        private static string ReplaceText2(string text)
        {
            text = Regex.Replace(text, @"\\n", "<br>");
            return text;
        }

        private string FormatText(string text)
        {
            if (codeFenceStarted)
                return text;

            // Code: `text`
            text = Regex.Replace(
                text,
                @"(?<!\w)`((?:\\`|[^`\r\n])+)`(?!\w)",
                m => "<code spellcheck=\"false\">" + m.Groups[1].Value.Replace("\\`", "`") + "</code>");

            // protect <code> blocks
            var codeBlocks = new List<string>();
            text = Regex.Replace(text, "<code spellcheck=\"false\">.*?</code>", m =>
            {
                codeBlocks.Add(m.Value);
                return $"{{CODE{codeBlocks.Count - 1}}}";
            }, RegexOptions.Singleline);

            // Bold: **text**
            text = Regex.Replace(
                text,
                @"(?<!\w)\*\*((?:\\\*|[^*\r\n])+?)\*\*(?!\w)",
                m => "<b>" + m.Groups[1].Value.Replace("\\*", "*") + "</b>");

            // Underline: __text__
            text = Regex.Replace(
                text,
                @"(?<!\w)__((?:\\_|[^_\r\n])+?)__(?!\w)",
                m => "<u>" + m.Groups[1].Value.Replace("\\_", "_") + "</u>");

            // Status: _STATUS_
            text = Regex.Replace(
                text,
                @"(?<![\w/:])_([A-Z]+)_(?![\w/])",
                "<i class=\"status $1\">$1</i>");

            // Italic: _text_
            text = Regex.Replace(
                text,
                @"(?<![\w/:])_((?:\\_|[^_\r\n])+?)_(?![\w/])",
                m => "<i>" + m.Groups[1].Value.Replace("\\_", "_") + "</i>");

            // /link:[tag] [tag] document.txt
            text = FormatLinks(text);

            // https://example.com/page?id=10
            text = FormatInternetLinks(text);

            // restore <code> blocks
            text = Regex.Replace(text, @"\{CODE(\d+)\}", m =>
                codeBlocks[int.Parse(m.Groups[1].Value)]);

            return text;
        }
    }
}
