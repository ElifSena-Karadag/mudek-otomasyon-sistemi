using MudekOtomasyon.API.DTOs;

namespace MudekOtomasyon.API.Services;

public interface ILearningOutcomeService
{
    Task<IEnumerable<LearningOutcomeDto>> GetAllAsync();
    Task<IEnumerable<LearningOutcomeDto>> GetByCourseIdAsync(int courseId);
    Task<LearningOutcomeDto?> GetByIdAsync(int id);
    Task<LearningOutcomeDto> CreateAsync(CreateLearningOutcomeDto dto);
    Task<bool> UpdateAsync(int id, UpdateLearningOutcomeDto dto);
    Task<bool> DeleteAsync(int id);
}

