using System.ComponentModel.DataAnnotations;

namespace MudekOtomasyon.API.Models;

public class Department
{
    [Key]
    public int Id { get; set; }

    [Required]
    public string Fakulte { get; set; } = "Mühendislik Fakültesi";

    [Required]
    public string Bolum { get; set; } = string.Empty;

    [Required]
    public string EgitimDili { get; set; } = string.Empty;

    [Required]
    public string Peo { get; set; } = string.Empty;
}
