namespace MicroDoc.Services
{
    public class DocChange
    { 
        public DateTime LastWriteTime { get; set; }
        public int Version { get; set; }
        public string Author { get; set; }
    }
}
