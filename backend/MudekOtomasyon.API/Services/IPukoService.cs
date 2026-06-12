using MudekOtomasyon.API.Models;
using MudekOtomasyon.API.DTOs;

namespace MudekOtomasyon.API.Services;

public interface IPukoService
{
    Task<IEnumerable<ImprovementAction>> GetAllAsync();
    Task<ImprovementAction> CreateAsync(ImprovementActionDto dto);
    Task<bool> UpdateAsync(int id, ImprovementActionDto dto); 
    Task<bool> DeleteAsync(int id);
}