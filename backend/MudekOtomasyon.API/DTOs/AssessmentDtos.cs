namespace MudekOtomasyon.API.DTOs;

public class ProgramOutcomeAssessmentDto
{
    public int ProgramOutcomeId { get; set; }
    public string Code { get; set; } = null!;
    public string Description { get; set; } = null!;
    public decimal? AttainmentRate { get; set; }
}

public class OutcomeRateDto
{
    public string Code { get; set; } = null!;
    public decimal? Rate { get; set; }
    public int CourseCount { get; set; }
}
