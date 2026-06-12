using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Services;

public class SurveyService : ISurveyService
{
    private readonly AppDbContext _context;

    public SurveyService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<SurveyDto>> GetAllSurveysAsync()
    {
        var surveys = await _context.Surveys.ToListAsync();
        return surveys.Select(s => new SurveyDto
        {
            Id = s.Id,
            Title = s.Title,
            Description = s.Description,
            CreatedAt = s.CreatedAt
        });
    }

    public async Task<SurveyDto?> GetSurveyByIdAsync(int id)
    {
        var survey = await _context.Surveys.FindAsync(id);
        if (survey == null) return null;

        return new SurveyDto
        {
            Id = survey.Id,
            Title = survey.Title,
            Description = survey.Description,
            CreatedAt = survey.CreatedAt
        };
    }

    public async Task<SurveyDto> CreateSurveyAsync(CreateSurveyDto dto)
    {
        var survey = new Survey
        {
            Title = dto.Title,
            Description = dto.Description,
            CreatedAt = DateTime.UtcNow
        };

        _context.Surveys.Add(survey);
        await _context.SaveChangesAsync();

        return new SurveyDto
        {
            Id = survey.Id,
            Title = survey.Title,
            Description = survey.Description,
            CreatedAt = survey.CreatedAt
        };
    }

    public async Task<SurveyDto?> UpdateSurveyAsync(int id, UpdateSurveyDto dto)
    {
        var survey = await _context.Surveys.FindAsync(id);
        if (survey == null) return null;

        survey.Title = dto.Title;
        survey.Description = dto.Description;

        await _context.SaveChangesAsync();

        return new SurveyDto
        {
            Id = survey.Id,
            Title = survey.Title,
            Description = survey.Description,
            CreatedAt = survey.CreatedAt
        };
    }

    public async Task<bool> DeleteSurveyAsync(int id)
    {
        var survey = await _context.Surveys.FindAsync(id);
        if (survey == null) return false;

        _context.Surveys.Remove(survey);
        await _context.SaveChangesAsync();

        return true;
    }
}

