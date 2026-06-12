using MudekOtomasyon.API.DTOs;

namespace MudekOtomasyon.API.Services;

public interface IStudentTranscriptService
{
    Task<List<OgrenciKarneDto>> GetCourseKarneleriAsync(int courseId);
    Task<OgrenciKarneDto?> GetStudentKarneAsync(int studentId);
}
