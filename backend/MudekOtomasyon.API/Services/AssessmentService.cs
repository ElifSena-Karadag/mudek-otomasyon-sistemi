using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Services;

public class AssessmentService : IAssessmentService
{
    private readonly AppDbContext _context;
    private readonly IMemoryCache _cache;
    private const string OutcomeRatesCacheKey = "OutcomeRatesCache";
    private const string ProgramAssessmentCacheKey = "ProgramAssessmentCache";

    public AssessmentService(AppDbContext context, IMemoryCache cache)
    {
        _context = context;
        _cache = cache;
    }

    public async Task<IEnumerable<ProgramOutcomeAssessmentDto>> GetProgramOutcomesAssessmentAsync()
    {
        if (_cache.TryGetValue(ProgramAssessmentCacheKey, out IEnumerable<ProgramOutcomeAssessmentDto>? cachedResult))
        {
            return cachedResult!;
        }

        var result = await _context.ProgramOutcomes
            .AsNoTracking()
            .Select(po => new ProgramOutcomeAssessmentDto
            {
                ProgramOutcomeId = po.Id,
                Code = po.Code,
                Description = po.Description,
                AttainmentRate = po.OutcomeMappings
                    .SelectMany(om => om.LearningOutcome.Evaluations)
                    .Average(e => (decimal?)e.AttainmentRate)
            })
            .ToListAsync();

        var cacheOptions = new MemoryCacheEntryOptions()
            .SetAbsoluteExpiration(TimeSpan.FromMinutes(5));

        _cache.Set(ProgramAssessmentCacheKey, result, cacheOptions);

        return result;
    }

    public async Task<EvaluationDto> CreateEvaluationAsync(CreateEvaluationDto dto)
    {
        var evaluation = new Evaluation
        {
            OcId = dto.OcId,
            AttainmentRate = dto.AttainmentRate,
            RawData = dto.RawData,
            CalculationDate = DateTime.UtcNow
        };

        _context.Evaluations.Add(evaluation);
        await _context.SaveChangesAsync();

        // Invalidate cache when new data is added
        _cache.Remove(OutcomeRatesCacheKey);
        _cache.Remove(ProgramAssessmentCacheKey);

        return new EvaluationDto
        {
            Id = evaluation.Id,
            OcId = evaluation.OcId,
            AttainmentRate = evaluation.AttainmentRate,
            CalculationDate = evaluation.CalculationDate,
            RawData = evaluation.RawData
        };
    }

    public async Task<bool> DeleteProgramOutcomeAssessmentAsync(int poId)
    {
        var po = await _context.ProgramOutcomes
            .Include(p => p.OutcomeMappings)
                .ThenInclude(om => om.LearningOutcome)
                    .ThenInclude(lo => lo.Evaluations)
            .FirstOrDefaultAsync(p => p.Id == poId);

        if (po == null) return false;

        var evaluationsToDelete = po.OutcomeMappings
            .SelectMany(om => om.LearningOutcome.Evaluations)
            .Distinct()
            .ToList();

        if (evaluationsToDelete.Any())
        {
            _context.Evaluations.RemoveRange(evaluationsToDelete);
            await _context.SaveChangesAsync();
            
            // Invalidate cache
            _cache.Remove(OutcomeRatesCacheKey);
            _cache.Remove(ProgramAssessmentCacheKey);
        }

        return true;
    }

    public async Task<IEnumerable<OutcomeRateDto>> GetOutcomeRatesAsync()
    {
        if (_cache.TryGetValue(OutcomeRatesCacheKey, out IEnumerable<OutcomeRateDto>? cachedResult))
        {
            Console.WriteLine("[PERFORMANCE] GetOutcomeRatesAsync returning from cache.");
            return cachedResult!;
        }

        var stopwatch = System.Diagnostics.Stopwatch.StartNew();

        var results = await _context.ProgramOutcomes
            .AsNoTracking()
            .Select(po => new OutcomeRateDto
            {
                Code = po.Code,
                Rate = po.OutcomeMappings
                    .SelectMany(om => om.LearningOutcome.Evaluations)
                    .Average(e => (decimal?)e.AttainmentRate) ?? 0m,
                CourseCount = po.OutcomeMappings
                    .Select(om => om.LearningOutcome.CourseId)
                    .Distinct()
                    .Count()
            })
            .ToListAsync();

        stopwatch.Stop();
        Console.WriteLine($"[PERFORMANCE] GetOutcomeRatesAsync optimized query execution time: {stopwatch.ElapsedMilliseconds} ms");

        var cacheOptions = new MemoryCacheEntryOptions()
            .SetAbsoluteExpiration(TimeSpan.FromMinutes(5));

        _cache.Set(OutcomeRatesCacheKey, results, cacheOptions);

        return results;
    }
}

