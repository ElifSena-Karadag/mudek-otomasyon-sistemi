using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Services;

public class LearningOutcomeService : ILearningOutcomeService
{
    private readonly AppDbContext _context;

    public LearningOutcomeService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<LearningOutcomeDto>> GetAllAsync()
    {
        var items = await _context.LearningOutcomes
            .Include(lo => lo.OutcomeMappings).ThenInclude(om => om.ProgramOutcome)
            .Include(lo => lo.Evaluations)
            .OrderBy(lo => lo.Id)
            .ToListAsync();

        return items.Select(ToDto);
    }

    public async Task<IEnumerable<LearningOutcomeDto>> GetByCourseIdAsync(int courseId)
    {
        var items = await _context.LearningOutcomes
            .Where(lo => lo.CourseId == courseId)
            .Include(lo => lo.OutcomeMappings).ThenInclude(om => om.ProgramOutcome)
            .Include(lo => lo.Evaluations)
            .OrderBy(lo => lo.Id)
            .ToListAsync();

        return items.Select(ToDto);
    }

    public async Task<LearningOutcomeDto?> GetByIdAsync(int id)
    {
        var lo = await _context.LearningOutcomes
            .Include(lo => lo.OutcomeMappings).ThenInclude(om => om.ProgramOutcome)
            .Include(lo => lo.Evaluations)
            .FirstOrDefaultAsync(lo => lo.Id == id);

        return lo == null ? null : ToDto(lo);
    }

    public async Task<LearningOutcomeDto> CreateAsync(CreateLearningOutcomeDto dto)
    {
        var lo = new LearningOutcome
        {
            CourseId = dto.CourseId,
            Code = dto.Kod,
            Description = dto.Aciklama
        };

        _context.LearningOutcomes.Add(lo);
        await _context.SaveChangesAsync();

        await SyncMappingsAsync(lo.Id, dto.IlgiliPcler);

        return await GetByIdAsync(lo.Id) ?? ToDto(lo);
    }

    public async Task<bool> UpdateAsync(int id, UpdateLearningOutcomeDto dto)
    {
        var lo = await _context.LearningOutcomes.FindAsync(id);
        if (lo == null) return false;

        lo.Code = dto.Kod;
        lo.Description = dto.Aciklama;
        await _context.SaveChangesAsync();

        await SyncMappingsAsync(id, dto.IlgiliPcler);
        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var lo = await _context.LearningOutcomes.FindAsync(id);
        if (lo == null) return false;

        _context.LearningOutcomes.Remove(lo);
        await _context.SaveChangesAsync();
        return true;
    }

    // OutcomeMappings'i yeni PC listesiyle senkronize et
    private async Task SyncMappingsAsync(int loId, List<string> pcCodes)
    {
        var existing = await _context.OutcomeMappings
            .Where(om => om.OcId == loId)
            .ToListAsync();
        _context.OutcomeMappings.RemoveRange(existing);

        foreach (var code in pcCodes.Distinct())
        {
            var normalized = code.Replace("-", "");
            var pc = await _context.ProgramOutcomes
                .FirstOrDefaultAsync(p => p.Code == code || p.Code == normalized);
            if (pc == null) continue;
            _context.OutcomeMappings.Add(new OutcomeMapping { PcId = pc.Id, OcId = loId, CorrelationLevel = 1 });
        }

        await _context.SaveChangesAsync();
    }

    private static LearningOutcomeDto ToDto(LearningOutcome lo) => new()
    {
        Id = lo.Id,
        CourseId = lo.CourseId,
        Kod = lo.Code,
        Aciklama = lo.Description,
        IlgiliPcler = lo.OutcomeMappings
            .Select(om => om.ProgramOutcome?.Code ?? "")
            .Where(c => c != "")
            .ToList(),
        Basari = lo.Evaluations.Any() && lo.Evaluations.Any(e => e.AttainmentRate.HasValue)
            ? $"%{lo.Evaluations.Where(e => e.AttainmentRate.HasValue).Average(e => (double)e.AttainmentRate!.Value):F1}"
            : "Hesaplanacak"
    };
}
