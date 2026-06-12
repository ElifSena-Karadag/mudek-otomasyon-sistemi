using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StudentQuestionScoresController : ControllerBase
{
    private readonly AppDbContext _context;
    public StudentQuestionScoresController(AppDbContext context) => _context = context;

    // GET /api/StudentQuestionScores/assessment/{assessmentId}
    // notlar yapısı: { studentId: { questionId: score } }
    // Döndürür: [{ questionPcMappingId, score }]
    [HttpGet("assessment/{assessmentId}")]
    public async Task<IActionResult> GetScores(long assessmentId)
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

                if (!a.TryGetProperty("notlar", out var notlarEl)
                    || notlarEl.ValueKind != JsonValueKind.Object)
                    return Ok(Array.Empty<object>());

                var scores = new List<object>();

                // notlar = { studentId: { questionId: score } }
                foreach (var student in notlarEl.EnumerateObject())
                {
                    if (student.Value.ValueKind != JsonValueKind.Object) continue;

                    foreach (var question in student.Value.EnumerateObject())
                    {
                        double score = 0;
                        if (question.Value.ValueKind == JsonValueKind.Number)
                            score = question.Value.GetDouble();
                        else if (question.Value.ValueKind == JsonValueKind.String)
                            double.TryParse(question.Value.GetString(), out score);

                        scores.Add(new
                        {
                            questionPcMappingId = ParseLong(question.Name),
                            score
                        });
                    }
                }

                return Ok(scores);
            }
        }

        return Ok(Array.Empty<object>());
    }

    private static long ParseLong(string s) =>
        long.TryParse(s, out var v) ? v : 0;
}
