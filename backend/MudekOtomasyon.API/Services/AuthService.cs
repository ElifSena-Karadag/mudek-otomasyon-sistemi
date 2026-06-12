using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Models;
using System;
using System.Threading.Tasks;

namespace MudekOtomasyon.API.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public AuthService(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public async Task<UserResponseDto> RegisterAsync(RegisterDto dto)
    {
        // Kamuran'ın Güvenlik Yaması: Girdileri temizle ve boşluk kontrolü yap
        var email = dto.Email?.Trim();
        var fullName = dto.FullName?.Trim();
        var password = dto.Password;

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(fullName) || string.IsNullOrWhiteSpace(password))
            throw new Exception("Lütfen tüm alanları geçerli bilgilerle doldurun.");

        // Aynı email ile kayıt var mı kontrol et (Temizlenmiş email ile)
        var existing = await _db.Users
            .FirstOrDefaultAsync(u => u.Email == email);

        if (existing != null)
            throw new Exception("Bu email zaten kayıtlı.");

        // Şifreyi hashle (düz metin kaydetme!)
        var user = new User
        {
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            FullName = fullName,
            Role = dto.Role
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return new UserResponseDto(user.Id, user.Email, user.FullName, user.Role);
    }

    public async Task<string> LoginAsync(LoginDto dto)
    {
        // Kamuran'ın Güvenlik Yaması: Giriş girdilerini temizle ve doğrula
        var email = dto.Email?.Trim();
        var password = dto.Password;

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            throw new Exception("Email ve şifre gereklidir.");

        // Kullanıcıyı bul (Temizlenmiş email ile)
        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email == email);

        if (user == null)
            throw new Exception("Email veya şifre hatalı.");

        // Şifreyi doğrula
        bool isValid = BCrypt.Net.BCrypt.Verify(password, user.PasswordHash);
        if (!isValid)
            throw new Exception("Email veya şifre hatalı.");

        // JWT token üret ve döndür
        return GenerateJwtToken(user);
    }

    private string GenerateJwtToken(User user)
    {
        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));

        var credentials = new SigningCredentials(
            key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(
                double.Parse(_config["Jwt:ExpireMinutes"]!)),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}