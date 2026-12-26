using System.Text;

namespace MicroDoc.Services
{
    public partial class Markup
    {
        private StringBuilder codeFence;
        private string codeFenceLanguage;
        private bool codeFenceStarted;

        private string TryParseCodeFence(string text)
        {
            if (codeFenceStarted)
                return null;

            text = text.Trim();

            if (!text.StartsWith("```"))
                return null;

            return text.Substring("```".Length);
        }

        private void StartCodeFence(string line)
        {
            if (!codeFenceStarted)
            {
                codeFenceLanguage = line;
                codeFenceStarted = true;
            }
            else
            {
                if (line.Trim() != "```")
                {
                    if (codeFence.Length > 0)
                        codeFence.Append("\n");

                    codeFence.Append(line);
                }
                else
                    EndCodeFence();
            }
        }

        private void EndCodeFence() {
            if (!codeFenceStarted)
                return;
            
            string text = codeFence.ToString();
            html.Append($"<pre data-language=\"{codeFenceLanguage}\" spellcheck=\"false\">")
                .Append(text)
                .Append("</pre>");
            
            codeFence.Clear();
            codeFenceLanguage = null;
            codeFenceStarted = false;
        }
    }
}
