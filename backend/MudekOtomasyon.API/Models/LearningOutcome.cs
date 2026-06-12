using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MudekOtomasyon.API.Models;

public class LearningOutcome
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int CourseId { get; set; }

    [ForeignKey(nameof(CourseId))]
    public Course Course { get; set; } = null!;

    [Required, MaxLength(10)]
    public string Code { get; set; } = null!; // ÖÇ1, ÖÇ2...

    [Required]
    public string Description { get; set; } = null!;

    // Navigation
    public ICollection<OutcomeMapping> OutcomeMappings { get; set; } = new List<OutcomeMapping>();
    public ICollection<Evaluation> Evaluations { get; set; } = new List<Evaluation>();
}
