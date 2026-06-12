using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Services;

public interface ISurveyService
{
    Task<IEnumerable<SurveyDto>> GetAllSurveysAsync();
    Task<SurveyDto?> GetSurveyByIdAsync(int id);
    Task<SurveyDto> CreateSurveyAsync(CreateSurveyDto dto);
    Task<SurveyDto?> UpdateSurveyAsync(int id, UpdateSurveyDto dto);
    Task<bool> DeleteSurveyAsync(int id);
}
