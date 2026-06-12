using MudekOtomasyon.API.DTOs;

namespace MudekOtomasyon.API.Services;

public interface IProgramOutcomeService
{
    Task<IEnumerable<ProgramOutcomeDto>> GetAllAsync();
    Task<ProgramOutcomeDto?> GetByIdAsync(int id);
    Task<ProgramOutcomeDto> CreateAsync(CreateProgramOutcomeDto dto);
    Task<bool> UpdateAsync(int id, UpdateProgramOutcomeDto dto);
    Task<bool> DeleteAsync(int id);
}

