using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LogsController : ControllerBase
{
    private readonly AppDbContext _context;

    public LogsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetLogs()
    {
        var logs = await _context.Logs
            .OrderByDescending(l => l.Id)
            .Select(l => new
            {
                id = l.Id,
                scope = l.Scope,
                islem = l.Islem,
                islemTuru = l.IslemTuru,
                yapanKisi = l.YapanKisi,
                rol = l.Rol,
                bolum = l.Bolum,
                dersKodu = l.DersKodu,
                dersAdi = l.DersAdi,
                tarihSaat = l.TarihSaat
            })
            .ToListAsync();

        return Ok(logs);
    }

    [HttpPost]
    public async Task<ActionResult<object>> CreateLog([FromBody] LogRequest request)
    {
        var log = new Log
        {
            Scope = request.Scope ?? "",
            Islem = request.Islem ?? "",
            IslemTuru = request.IslemTuru ?? "",
            YapanKisi = request.YapanKisi ?? "",
            Rol = request.Rol ?? "",
            Bolum = request.Bolum ?? "",
            DersKodu = request.DersKodu ?? "",
            DersAdi = request.DersAdi ?? "",
            TarihSaat = request.TarihSaat ?? DateTime.Now.ToString("dd.MM.yyyy HH:mm:ss")
        };

        _context.Logs.Add(log);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetLogs), new { id = log.Id }, new
        {
            id = log.Id,
            scope = log.Scope,
            islem = log.Islem,
            islemTuru = log.IslemTuru,
            yapanKisi = log.YapanKisi,
            rol = log.Rol,
            bolum = log.Bolum,
            dersKodu = log.DersKodu,
            dersAdi = log.DersAdi,
            tarihSaat = log.TarihSaat
        });
    }

}

public class LogRequest
{
    public string? Scope { get; set; }
    public string? Islem { get; set; }
    public string? IslemTuru { get; set; }
    public string? YapanKisi { get; set; }
    public string? Rol { get; set; }
    public string? Bolum { get; set; }
    public string? DersKodu { get; set; }
    public string? DersAdi { get; set; }
    public string? TarihSaat { get; set; }
}
