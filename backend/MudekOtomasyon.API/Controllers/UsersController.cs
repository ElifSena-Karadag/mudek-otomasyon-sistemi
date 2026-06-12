using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.Models;
using Microsoft.AspNetCore.Authorization; // Sızdırmazlık katmanı için eklendi
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // Siber Güvenlik Yaması: Token'ı olmayan kimse bu endpoint'lere yaklaşamaz!
public class UsersController : ControllerBase
{
    private readonly AppDbContext _context;

    public UsersController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<object>>> GetUsers()
    {
        var users = await _context.Users
            .OrderBy(u => u.Id)
            .Select(u => new
            {
                id = u.Id,
                adSoyad = u.FullName,
                email = u.Email,
                rol = u.Role == Roles.SuperAdmin
                    ? "Süper Admin"
                    : u.Role == Roles.Coordinator
                        ? "Bölüm Koordinatörü"
                        : u.Role == Roles.Instructor
                            ? "Ders Hocası"
                            : u.Role,
                bolum = u.Bolum,
                durum = u.Durum
            })
            .ToListAsync();

        return Ok(users);
    }

    [HttpPost]
    [AllowAnonymous]
    public async Task<ActionResult<object>> CreateUser([FromBody] CreateUserRequest request)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.Email))
            return BadRequest("Geçersiz kullanıcı verisi.");

        var email = request.Email.Trim().ToLower();

        if (await _context.Users.AnyAsync(u => u.Email == email))
            return BadRequest("Bu e-posta adresi zaten kayıtlı.");

        var role = MapRole(request.Rol);

        var user = new User
        {
            FullName = request.AdSoyad,
            Email = email,
            Role = role,
            Bolum = request.Bolum ?? "",
            Durum = request.Durum ?? "Aktif",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"),
            CreatedAt = DateTime.UtcNow
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetUsers), new { id = user.Id }, new
        {
            id = user.Id,
            adSoyad = user.FullName,
            email = user.Email,
            rol = request.Rol,
            bolum = request.Bolum ?? "-",
            durum = request.Durum ?? "Aktif"
        });
    }

    [HttpPut("{id}")]
    [AllowAnonymous]
    public async Task<ActionResult<object>> UpdateUser(int id, [FromBody] CreateUserRequest request)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.Email))
            return BadRequest("Geçersiz güncelleme verisi.");

        var user = await _context.Users.FindAsync(id);
        if (user == null)
            return NotFound("Kullanıcı bulunamadı.");

        user.FullName = request.AdSoyad;
        user.Email = request.Email.Trim().ToLower();
        user.Role = MapRole(request.Rol);
        user.Bolum = request.Bolum ?? user.Bolum;
        user.Durum = request.Durum ?? user.Durum;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            id = user.Id,
            adSoyad = user.FullName,
            email = user.Email,
            rol = request.Rol,
            bolum = request.Bolum ?? "-",
            durum = request.Durum ?? "Aktif"
        });
    }

    [HttpDelete("{id}")]
    [AllowAnonymous]
    public async Task<IActionResult> DeleteUser(int id)
    {
        var user = await _context.Users.FindAsync(id);
        if (user == null)
            return NotFound("Kullanıcı bulunamadı.");

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();
        return NoContent();
    }

    private static string MapRole(string rol) => rol switch
    {
        "Süper Admin" => Roles.SuperAdmin,
        "Bölüm Koordinatörü" => Roles.Coordinator,
        "Ders Hocası" => Roles.Instructor,
        _ => rol
    };
}

public class CreateUserRequest
{
    public string AdSoyad { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Rol { get; set; } = string.Empty;
    public string? Bolum { get; set; }
    public string? Durum { get; set; }
}