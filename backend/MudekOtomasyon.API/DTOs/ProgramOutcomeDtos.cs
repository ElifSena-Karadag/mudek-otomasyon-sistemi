namespace MudekOtomasyon.API.DTOs;

public class ProgramOutcomeDto
{
    public int Id { get; set; }
    public string Code { get; set; } = null!;
    public string Description { get; set; } = null!;
}

public class UpdateProgramOutcomeDto
{
    public string Code { get; set; } = null!;
    public string Description { get; set; } = null!;
}

