using MudekOtomasyon.API.DTOs;

namespace MudekOtomasyon.API.Services;

public interface IAssessmentService
{
    Task<IEnumerable<ProgramOutcomeAssessmentDto>> GetProgramOutcomesAssessmentAsync();
    Task<EvaluationDto> CreateEvaluationAsync(CreateEvaluationDto dto);
    Task<bool> DeleteProgramOutcomeAssessmentAsync(int poId);
    Task<IEnumerable<OutcomeRateDto>> GetOutcomeRatesAsync();
}

