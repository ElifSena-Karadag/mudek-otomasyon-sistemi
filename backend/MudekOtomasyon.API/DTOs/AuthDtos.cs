using System.ComponentModel.DataAnnotations;

namespace MudekOtomasyon.API.DTOs;

public record LoginDto
{
    [Required(ErrorMessage = "E-posta adresi zorunludur.")]
    [EmailAddress(ErrorMessage = "Geçersiz e-posta formatı.")]
    public string Email { get; init; } = default!;

    [Required(ErrorMessage = "Şifre zorunludur.")]
    [MinLength(6, ErrorMessage = "Şifre en az 6 karakter olmalıdır.")]
    public string Password { get; init; } = default!;
}

public record RegisterDto
{
    [Required(ErrorMessage = "E-posta adresi zorunludur.")]
    [EmailAddress(ErrorMessage = "Geçersiz e-posta formatı.")]
    public string Email { get; init; } = default!;

    [Required(ErrorMessage = "Şifre zorunludur.")]
    [MinLength(6, ErrorMessage = "Şifre en az 6 karakter olmalıdır.")]
    public string Password { get; init; } = default!;

    [Required(ErrorMessage = "Ad Soyad zorunludur.")]
    public string FullName { get; init; } = default!;

    [Required(ErrorMessage = "Bölüm alanı zorunludur.")]
    public string Bolum { get; init; } = default!;

    [Required(ErrorMessage = "Rol alanı zorunludur.")]
    public string Role { get; init; } = "Instructor";

    [Required(ErrorMessage = "Durum alanı zorunludur.")]
    public string Status { get; init; } = default!;
}

public record UserResponseDto(
    int Id,
    string Email,
    string FullName,
    string Role
);