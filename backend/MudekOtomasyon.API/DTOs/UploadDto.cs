using Microsoft.AspNetCore.Http;

namespace MudekOtomasyon.API.DTOs;

public class UploadDto
{
    public IFormFile File { get; set; } = null!;
    public int CourseId { get; set; }
    public string Category { get; set; } = string.Empty;
    public int UploadedBy { get; set; }
}