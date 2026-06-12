using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MudekOtomasyon.API.Models;

public class CourseEvidence
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int CourseId { get; set; }

    [ForeignKey(nameof(CourseId))]
    public Course Course { get; set; } = null!;

    [Required, MaxLength(255)]
    public string FileName { get; set; } = null!;

    [Required, MaxLength(255)]
    public string FilePath { get; set; } = null!;

    [Required]
    public string Category { get; set; } = null!; // "Best" | "Mid" | "Weak"

    public DateTime UploadDate { get; set; } = DateTime.UtcNow;

    public int? UploadedBy { get; set; }

    [ForeignKey(nameof(UploadedBy))]
    public User? Uploader { get; set; }
}
