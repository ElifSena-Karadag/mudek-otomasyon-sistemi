namespace MudekOtomasyon.API.DTOs;

public class CreateEvaluationDto
{
    public int OcId { get; set; }
    public decimal? AttainmentRate { get; set; }
    public string? RawData { get; set; }
}

public class EvaluationDto
{
    public int Id { get; set; }
    public int OcId { get; set; }
    public decimal? AttainmentRate { get; set; }
    public DateTime CalculationDate { get; set; }
    public string? RawData { get; set; }
}

