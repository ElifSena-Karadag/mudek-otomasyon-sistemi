using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CourseAssessmentsController : ControllerBase
{
    private readonly AppDbContext _context;
    public CourseAssessmentsController(AppDbContext context) => _context = context;

    // GET /api/CourseAssessments/course/{courseId}
    [HttpGet("course/{courseId}")]
    public async Task<IActionResult> GetByCourse(int courseId)
    {
        var course = await _context.Courses.FindAsync(courseId);
        if (course == null) return NotFound();

        if (string.IsNullOrEmpty(course.DegerlendirmelerJson))
            return Ok(Array.Empty<object>());

        var list = JsonSerializer.Deserialize<List<JsonElement>>(course.DegerlendirmelerJson)
                   ?? new List<JsonElement>();

        return Ok(list);
    }

    // PUT /api/CourseAssessments/course/{courseId}
    [HttpPut("course/{courseId}")]
    public async Task<IActionResult> SaveByCourse(int courseId, [FromBody] JsonElement body)
    {
        var course = await _context.Courses.FindAsync(courseId);
        if (course == null) return NotFound();

        course.DegerlendirmelerJson = body.GetRawText();
        await _context.SaveChangesAsync();
        return Ok();
    }
}
