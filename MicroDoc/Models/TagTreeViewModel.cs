using MicroDoc.Services;

namespace MicroDoc.Models
{
    public class TagTreeViewModel
    {
        public string Id { get; set; }
        public DomainOptions.Domain Domain { get; set; }
        public List<TagNode> Nodes { get; set; } = new();
        public TagNode TemplateNode { get; set; } = new TagNode { Tag = "*template*" };
        public string SelectedTag { get; set; }
    }
}