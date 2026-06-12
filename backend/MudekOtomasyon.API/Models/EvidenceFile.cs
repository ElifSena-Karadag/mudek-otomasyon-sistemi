using System;

namespace MudekOtomasyon.API.Models;

public class EvidenceFile
{
    public int Id { get; set; }
    public int CourseId { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string FilePath { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public DateTime UploadDate { get; set; } = DateTime.UtcNow;
    public int UploadedBy { get; set; }
}