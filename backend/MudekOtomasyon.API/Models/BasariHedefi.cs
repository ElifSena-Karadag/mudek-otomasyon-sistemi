using System.ComponentModel.DataAnnotations;

namespace MudekOtomasyon.API.Models;

public class BasariHedefi
{
    [Key]
    public int Id { get; set; }

    [Required, MaxLength(20)]
    public string Kod { get; set; } = null!;

    [Required]
    public string Aciklama { get; set; } = null!;

    [Required]
    public string IlgiliPcler { get; set; } = string.Empty;

    public string Basari { get; set; } = "Hesaplanacak";
}
