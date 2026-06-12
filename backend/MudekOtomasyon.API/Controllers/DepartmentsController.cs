using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DepartmentsController : ControllerBase
{
    private readonly AppDbContext _context;

    public DepartmentsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetDepartments()
    {
        var list = await _context.Departments
            .OrderBy(d => d.Id)
            .Select(d => new
            {
                id = d.Id,
                fakulte = d.Fakulte,
                bolum = d.Bolum,
                egitimDili = d.EgitimDili,
                peo = d.Peo
            })
            .ToListAsync();

        return Ok(list);
    }

    [HttpPost]
    public async Task<ActionResult<object>> CreateDepartment([FromBody] DepartmentRequest request)
    {
        var exists = await _context.Departments.AnyAsync(d =>
            d.Bolum == request.Bolum && d.EgitimDili == request.EgitimDili);

        if (exists)
            return BadRequest("Bu bölüm ve eğitim dili zaten kayıtlı.");

        var item = new Department
        {
            Fakulte = request.Fakulte ?? "Mühendislik Fakültesi",
            Bolum = request.Bolum,
            EgitimDili = request.EgitimDili,
            Peo = request.Peo
        };

        _context.Departments.Add(item);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetDepartments), new { id = item.Id }, ToDto(item));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<object>> UpdateDepartment(int id, [FromBody] DepartmentRequest request)
    {
        var item = await _context.Departments.FindAsync(id);
        if (item == null)
            return NotFound("Bölüm bulunamadı.");

        item.Fakulte = request.Fakulte ?? "Mühendislik Fakültesi";
        item.Bolum = request.Bolum;
        item.EgitimDili = request.EgitimDili;
        item.Peo = request.Peo;

        await _context.SaveChangesAsync();
        return Ok(ToDto(item));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteDepartment(int id)
    {
        var item = await _context.Departments.FindAsync(id);
        if (item == null)
            return NotFound("Bölüm bulunamadı.");

        _context.Departments.Remove(item);
        await _context.SaveChangesAsync();
        return NoContent();
    }

    private static object ToDto(Department d) => new
    {
        id = d.Id,
        fakulte = d.Fakulte,
        bolum = d.Bolum,
        egitimDili = d.EgitimDili,
        peo = d.Peo
    };
}

public class DepartmentRequest
{
    public string? Fakulte { get; set; }
    public string Bolum { get; set; } = string.Empty;
    public string EgitimDili { get; set; } = string.Empty;
    public string Peo { get; set; } = string.Empty;
}
