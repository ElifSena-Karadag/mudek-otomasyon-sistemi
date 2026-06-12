using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MudekOtomasyon.API.Models;

public class Evaluation
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int OcId { get; set; }

    [ForeignKey(nameof(OcId))]
    public LearningOutcome LearningOutcome { get; set; } = null!;

    [Column(TypeName = "decimal(5,2)")]
    public decimal? AttainmentRate { get; set; } // % oran

    public DateTime CalculationDate { get; set; } = DateTime.UtcNow;

    [Column(TypeName = "json")]
    public string? RawData { get; set; } // JSON string olarak saklanır
}
