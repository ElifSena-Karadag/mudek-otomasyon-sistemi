using Microsoft.AspNetCore.Mvc;
using MudekOtomasyon.API.Services;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StudentTranscriptController : ControllerBase
{
    private readonly IStudentTranscriptService _service;
    public StudentTranscriptController(IStudentTranscriptService service) => _service = service;

    // GET /api/StudentTranscript/course/{courseId}
    // Bir dersteki tüm öğrencilerin karnelerini döner
    [HttpGet("course/{courseId}")]
    public async Task<IActionResult> GetByCourse(int courseId)
    {
        var result = await _service.GetCourseKarneleriAsync(courseId);
        return Ok(result);
    }

    // GET /api/StudentTranscript/student/{studentId}
    // Tek öğrencinin karnesini döner
    [HttpGet("student/{studentId}")]
    public async Task<IActionResult> GetByStudent(int studentId)
    {
        var result = await _service.GetStudentKarneAsync(studentId);
        if (result == null) return NotFound();
        return Ok(result);
    }
}
