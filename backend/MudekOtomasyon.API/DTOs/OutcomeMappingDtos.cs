namespace MudekOtomasyon.API.DTOs;

public class OutcomeMappingDto
{
    public int Id { get; set; }
    public int PcId { get; set; }
    public string ProgramOutcomeCode { get; set; } = null!;
    public int OcId { get; set; }
    public string LearningOutcomeCode { get; set; } = null!;
    public int CorrelationLevel { get; set; }
}

public class UpdateMappingLevelDto
{
    public int CorrelationLevel { get; set; }
}

