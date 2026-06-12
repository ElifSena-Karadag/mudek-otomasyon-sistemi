using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MudekOtomasyon.API.Models;

public class OutcomeMapping
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int PcId { get; set; } // program_outcomes FK

    [ForeignKey(nameof(PcId))]
    public ProgramOutcome ProgramOutcome { get; set; } = null!;

    [Required]
    public int OcId { get; set; } // learning_outcomes FK

    [ForeignKey(nameof(OcId))]
    public LearningOutcome LearningOutcome { get; set; } = null!;

    public int CorrelationLevel { get; set; } = 0; // 1-3 veya 1-5
}
