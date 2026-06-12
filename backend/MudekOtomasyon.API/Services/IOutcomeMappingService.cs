using MudekOtomasyon.API.DTOs;

namespace MudekOtomasyon.API.Services;

public interface IOutcomeMappingService
{
    Task<IEnumerable<OutcomeMappingDto>> GetAllMatrixAsync();
    Task<IEnumerable<OutcomeMappingDto>> GetMatrixByCourseIdAsync(int courseId);
    Task<bool> UpdateMappingLevelAsync(int courseId, int pcId, int ocId, int correlationLevel);
}

