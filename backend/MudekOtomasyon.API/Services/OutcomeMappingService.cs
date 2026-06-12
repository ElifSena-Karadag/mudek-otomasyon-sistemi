using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Services;

public class OutcomeMappingService : IOutcomeMappingService
{
    private readonly AppDbContext _context;

    public OutcomeMappingService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<OutcomeMappingDto>> GetAllMatrixAsync()
    {
        return await _context.OutcomeMappings
            .AsNoTracking()
            .Select(om => new OutcomeMappingDto
            {
                Id = om.Id,
                PcId = om.PcId,
                ProgramOutcomeCode = om.ProgramOutcome.Code,
                OcId = om.OcId,
                LearningOutcomeCode = om.LearningOutcome.Code,
                CorrelationLevel = om.CorrelationLevel
            })
            .ToListAsync();
    }

    public async Task<IEnumerable<OutcomeMappingDto>> GetMatrixByCourseIdAsync(int courseId)
    {
        return await _context.OutcomeMappings
            .AsNoTracking()
            .Where(om => om.LearningOutcome.CourseId == courseId)
            .Select(om => new OutcomeMappingDto
            {
                Id = om.Id,
                PcId = om.PcId,
                ProgramOutcomeCode = om.ProgramOutcome.Code,
                OcId = om.OcId,
                LearningOutcomeCode = om.LearningOutcome.Code,
                CorrelationLevel = om.CorrelationLevel
            })
            .ToListAsync();
    }

    public async Task<bool> UpdateMappingLevelAsync(int courseId, int pcId, int ocId, int correlationLevel)
    {
        var mapping = await _context.OutcomeMappings
            .Include(om => om.LearningOutcome)
            .FirstOrDefaultAsync(om => om.PcId == pcId && om.OcId == ocId && om.LearningOutcome.CourseId == courseId);

        if (mapping == null)
        {
            // If mapping doesn't exist, we might want to create it.
            // Let's check if PC and OC are valid.
            var pcExists = await _context.ProgramOutcomes.AnyAsync(pc => pc.Id == pcId);
            var ocExists = await _context.LearningOutcomes.AnyAsync(oc => oc.Id == ocId && oc.CourseId == courseId);

            if (!pcExists || !ocExists) return false;

            mapping = new OutcomeMapping
            {
                PcId = pcId,
                OcId = ocId,
                CorrelationLevel = correlationLevel
            };
            _context.OutcomeMappings.Add(mapping);
        }
        else
        {
            mapping.CorrelationLevel = correlationLevel;
        }

        await _context.SaveChangesAsync();
        return true;
    }
}

