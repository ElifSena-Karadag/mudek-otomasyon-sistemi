using System;
using System.ComponentModel.DataAnnotations;

namespace MudekOtomasyon.API.Models;

public class User
{
    public int Id { get; set; }

    [Required(ErrorMessage = "E-posta adresi zorunludur.")]
    [EmailAddress(ErrorMessage = "Geçersiz e-posta formatı.")] 
    public string Email { get; set; } = "";

    public string PasswordHash { get; set; } = "";

    [Required(ErrorMessage = "Ad Soyad zorunludur.")]
    public string FullName { get; set; } = ""; // adSoyad alanı

    [Required(ErrorMessage = "Rol alanı zorunludur.")]
    public string Role { get; set; } = "Instructor"; // rol alanı

    [Required(ErrorMessage = "Bölüm alanı zorunludur.")]
    public string Bolum { get; set; } = ""; // bolum alanı

    [Required(ErrorMessage = "Durum alanı zorunludur.")]
    public string Durum { get; set; } = "Aktif"; // durum alanı

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public static class Roles
{
    public const string SuperAdmin = "SuperAdmin";
    public const string Coordinator = "Coordinator";
    public const string Instructor = "Instructor";
    public const string Reviewer = "Reviewer";
}