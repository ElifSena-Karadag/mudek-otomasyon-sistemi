using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Services;

public class ProgramOutcomeService : IProgramOutcomeService
{
    private readonly AppDbContext _context;

    public ProgramOutcomeService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<ProgramOutcomeDto>> GetAllAsync()
    {
        return await _context.ProgramOutcomes
            .Select(po => new ProgramOutcomeDto
            {
                Id = po.Id,
                Code = po.Code,
                Description = po.Description
            }).ToListAsync();
    }

    public async Task<ProgramOutcomeDto?> GetByIdAsync(int id)
    {
        var po = await _context.ProgramOutcomes.FindAsync(id);
        if (po == null) return null;

        return new ProgramOutcomeDto
        {
            Id = po.Id,
            Code = po.Code,
            Description = po.Description
        };
    }

    public async Task<ProgramOutcomeDto> CreateAsync(CreateProgramOutcomeDto dto)
    {
        var po = new ProgramOutcome
        {
            Code = dto.Code,
            Description = dto.Description
        };

        _context.ProgramOutcomes.Add(po);
        await _context.SaveChangesAsync();

        return new ProgramOutcomeDto
        {
            Id = po.Id,
            Code = po.Code,
            Description = po.Description
        };
    }

    public async Task<bool> UpdateAsync(int id, UpdateProgramOutcomeDto dto)
    {
        var po = await _context.ProgramOutcomes.FindAsync(id);
        if (po == null) return false;

        po.Code = dto.Code;
        po.Description = dto.Description;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var po = await _context.ProgramOutcomes.FindAsync(id);
        if (po == null) return false;

        _context.ProgramOutcomes.Remove(po);
        await _context.SaveChangesAsync();
        return true;
    }
}

