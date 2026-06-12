using System.ComponentModel.DataAnnotations;

namespace MudekOtomasyon.API.Models;
public class Survey
{
    [Key]
    public int Id { get; set; }

    [Required]
    [StringLength(200)]
    public string Title { get; set; } = null!;

    public string? Description { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
