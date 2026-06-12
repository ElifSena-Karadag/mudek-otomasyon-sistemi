using System;

namespace MudekOtomasyon.API.DTOs;

public class EvidenceFileDto
{
    public int Id { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public DateTime UploadDate { get; set; }
    public int CourseId { get; set; }
}