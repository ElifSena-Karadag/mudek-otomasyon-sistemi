using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Models;
using MudekOtomasyon.API.Services;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    // Herkes erişebilir
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        try
        {
            var user = await _authService.RegisterAsync(dto);
            return Created("", user);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // Herkes erişebilir
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        try
        {
            var token = await _authService.LoginAsync(dto);
            return Ok(new { token });
        }
        catch (Exception ex)
        {
            return Unauthorized(new { message = ex.Message });
        }
    }

    // Sadece SuperAdmin erişebilir
    [HttpGet("users")]
    [Authorize(Roles = Roles.SuperAdmin)]
    public IActionResult GetAllUsers()
    {
        return Ok(new { message = "Sadece SuperAdmin bu listeyi görebilir" });
    }

    // SuperAdmin ve Coordinator erişebilir
    [HttpGet("reports")]
    [Authorize(Roles = $"{Roles.SuperAdmin},{Roles.Coordinator}")]
    public IActionResult GetReports()
    {
        return Ok(new { message = "Raporlar burada" });
    }

    // Giriş yapmış herkes erişebilir (rol fark etmez)
    [HttpGet("me")]
    [Authorize]
    public IActionResult GetCurrentUser()
    {
        var email = User.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value;
        var role = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
        return Ok(new { email, role });
    }
}
