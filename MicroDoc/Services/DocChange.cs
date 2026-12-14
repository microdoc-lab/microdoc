namespace MicroDoc.Services
{
    public class DocChange
    { 
        public string Document { get; set; }
        public DateTime LastWriteTime { get; set; }
        public int Version { get; set; }
        public string Author { get; set; }
    }
}
