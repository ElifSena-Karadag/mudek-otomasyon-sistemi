using MudekOtomasyon.API.DTOs;

namespace MudekOtomasyon.API.Services;

public interface IAuthService
{
    Task<string> LoginAsync(LoginDto dto);
    Task<UserResponseDto> RegisterAsync(RegisterDto dto);
}
