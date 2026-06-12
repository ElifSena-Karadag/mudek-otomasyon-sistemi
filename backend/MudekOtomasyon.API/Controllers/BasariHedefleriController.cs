using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BasariHedefleriController : ControllerBase
{
    private readonly AppDbContext _context;

    public BasariHedefleriController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetAll()
    {
        var list = await _context.BasariHedefleri.OrderBy(x => x.Id).ToListAsync();

        return Ok(list.Select(x => new
        {
            id = x.Id,
            kod = x.Kod,
            aciklama = x.Aciklama,
            ilgiliPcler = x.IlgiliPcler
                .Split(',', StringSplitOptions.RemoveEmptyEntries)
                .Select(p => p.Trim())
                .ToList(),
            basari = x.Basari
        }));
    }

    [HttpPost]
    public async Task<ActionResult> Create([FromBody] BasariHedefiRequest request)
    {
        var entity = new BasariHedefi
        {
            Kod = request.Kod,
            Aciklama = request.Aciklama,
            IlgiliPcler = string.Join(",", request.IlgiliPcler ?? []),
            Basari = request.Basari ?? "Hesaplanacak"
        };

        _context.BasariHedefleri.Add(entity);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { id = entity.Id }, ToDto(entity));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult> Update(int id, [FromBody] BasariHedefiRequest request)
    {
        var item = await _context.BasariHedefleri.FindAsync(id);
        if (item == null)
            return NotFound();

        item.Kod = request.Kod;
        item.Aciklama = request.Aciklama;
        item.IlgiliPcler = string.Join(",", request.IlgiliPcler ?? []);
        item.Basari = request.Basari ?? item.Basari;

        await _context.SaveChangesAsync();
        return Ok(ToDto(item));
    }

    private static object ToDto(BasariHedefi x) => new
    {
        id = x.Id,
        kod = x.Kod,
        aciklama = x.Aciklama,
        ilgiliPcler = x.IlgiliPcler
            .Split(',', StringSplitOptions.RemoveEmptyEntries)
            .Select(p => p.Trim())
            .ToList(),
        basari = x.Basari
    };

    [HttpDelete("{id}")]
    public async Task<ActionResult> Delete(int id)
    {
        var item = await _context.BasariHedefleri.FindAsync(id);
        if (item == null)
            return NotFound();

        _context.BasariHedefleri.Remove(item);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}

public class BasariHedefiRequest
{
    public string Kod { get; set; } = string.Empty;
    public string Aciklama { get; set; } = string.Empty;
    public List<string>? IlgiliPcler { get; set; }
    public string? Basari { get; set; }
}
