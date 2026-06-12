using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.Models;
using MudekOtomasyon.API.DTOs;

namespace MudekOtomasyon.API.Services;

public class PukoService : IPukoService
{
    private readonly AppDbContext _context;

    public PukoService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<ImprovementAction>> GetAllAsync()
    {
        return await _context.ImprovementActions.ToListAsync();
    }

    public async Task<ImprovementAction> CreateAsync(ImprovementActionDto dto)
    {
        var action = new ImprovementAction
        {
            Title = dto.Title,
            Description = dto.Description,
            Status = dto.Status
        };
        _context.ImprovementActions.Add(action);
        await _context.SaveChangesAsync();
        return action;
    }


    public async Task<bool> UpdateAsync(int id, ImprovementActionDto dto)
    {
        var action = await _context.ImprovementActions.FindAsync(id);
        if (action == null) return false;

        action.Title = dto.Title;
        action.Description = dto.Description;
        action.Status = dto.Status;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var action = await _context.ImprovementActions.FindAsync(id);
        if (action == null) return false;

        _context.ImprovementActions.Remove(action);
        await _context.SaveChangesAsync();
        return true;
    }
}