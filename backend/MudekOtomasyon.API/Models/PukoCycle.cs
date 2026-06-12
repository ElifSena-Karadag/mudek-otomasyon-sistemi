using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MudekOtomasyon.API.Models;
public class PukoCycle
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int CourseId { get; set; }

    [ForeignKey(nameof(CourseId))]
    public Course Course { get; set; } = null!;

    [Required]
    public string ProblemDefinition { get; set; } = null!;

    [Required]
    public string ActionPlan { get; set; } = null!;

    public string Status { get; set; } = "Tespit Edildi"; // "Tespit Edildi" | "Uygulanıyor" | "Tamamlandı"

    public DateOnly? ImprovementDate { get; set; }
}
