using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class QuestionPcMappingsController : ControllerBase
{
    private readonly AppDbContext _context;
    public QuestionPcMappingsController(AppDbContext context) => _context = context;

    // GET /api/QuestionPcMappings/assessment/{assessmentId}
    // assessmentId, degerlendirme objesinin "id" alanıdır
    [HttpGet("assessment/{assessmentId}")]
    public async Task<IActionResult> GetQuestions(long assessmentId)
    {
        var courses = await _context.Courses
            .Where(c => c.DegerlendirmelerJson != null)
            .ToListAsync();

        foreach (var course in courses)
        {
            var assessments = JsonSerializer.Deserialize<List<JsonElement>>(course.DegerlendirmelerJson!);
            if (assessments == null) continue;

            foreach (var a in assessments)
            {
                if (!a.TryGetProperty("id", out var idEl)) continue;
                long id = idEl.ValueKind == JsonValueKind.Number ? idEl.GetInt64() : 0;
                if (id != assessmentId) continue;

                if (a.TryGetProperty("sorular", out var soruEl))
                    return Ok(JsonSerializer.Deserialize<List<JsonElement>>(soruEl.GetRawText()));

                return Ok(Array.Empty<object>());
            }
        }

        return Ok(Array.Empty<object>());
    }
}
