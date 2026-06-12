using System.ComponentModel.DataAnnotations;

namespace MudekOtomasyon.API.Models;

public class ProgramOutcome
{
    [Key]
    public int Id { get; set; }

    [Required, MaxLength(10)]
    public string Code { get; set; } = null!; // PÇ1, PÇ2...

    [Required]
    public string Description { get; set; } = null!;

    // Navigation
    public ICollection<OutcomeMapping> OutcomeMappings { get; set; } = new List<OutcomeMapping>();
}
