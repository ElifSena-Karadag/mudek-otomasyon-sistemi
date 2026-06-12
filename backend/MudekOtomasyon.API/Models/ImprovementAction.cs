namespace MudekOtomasyon.API.Models;

public class ImprovementAction
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = "Açık"; 
    public DateTime CreatedAt { get; set; } = DateTime.Now;
}