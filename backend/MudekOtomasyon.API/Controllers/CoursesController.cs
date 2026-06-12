using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CoursesController : ControllerBase
{
    private readonly AppDbContext _context;

    public CoursesController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetCourses()
    {
        var raw = await _context.Courses
            .Include(c => c.Instructor)
            .Include(c => c.Students)
            .OrderBy(c => c.Id)
            .ToListAsync();

        var courses = raw.Select(c => (object)new
        {
            id = c.Id,
            dersKodu = c.CourseCode,
            dersAdi = c.CourseName,
            kredi = c.Kredi,
            akts = c.Akts,
            bolum = c.Bolum,
            donem = (c.AcademicYear ?? "2025-2026") + " " + c.Semester,
            hoca = c.Instructor != null ? c.Instructor.FullName : "",
            ogrenciler = c.Students.Select(s => new
            {
                id = s.Id,
                ogrenciNo = s.OgrenciNo,
                adSoyad = s.AdSoyad
            }).ToList(),
            degerlendirmeler = c.DegerlendirmelerJson != null
                ? JsonSerializer.Deserialize<List<object>>(c.DegerlendirmelerJson) ?? new List<object>()
                : new List<object>()
        }).ToList();

        return Ok(courses);
    }

    [HttpPost]
    public async Task<ActionResult<object>> CreateCourse([FromBody] CourseRequest request)
    {
        var code = request.DersKodu.Trim().ToUpper();

        if (await _context.Courses.AnyAsync(c => c.CourseCode == code))
            return BadRequest("Bu ders kodu zaten kayıtlı.");

        var termParts = SplitTerm(request.Donem);

        var course = new Course
        {
            CourseCode = code,
            CourseName = request.DersAdi.Trim(),
            AcademicYear = termParts.academicYear,
            Semester = termParts.semester,
            Kredi = request.Kredi ?? "",
            Akts = request.Akts ?? "",
            Bolum = request.Bolum ?? "Bilgisayar Mühendisliği"
        };

        _context.Courses.Add(course);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetCourses), new { id = course.Id }, ToFrontendCourse(course, request));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<object>> UpdateCourse(int id, [FromBody] CourseRequest request)
    {
        var course = await _context.Courses.FindAsync(id);
        if (course == null)
            return NotFound("Ders bulunamadı.");

        var code = request.DersKodu.Trim().ToUpper();

        if (await _context.Courses.AnyAsync(c => c.CourseCode == code && c.Id != id))
            return BadRequest("Bu ders kodu başka bir derste kullanılıyor.");

        var termParts = SplitTerm(request.Donem);

        course.CourseCode = code;
        course.CourseName = request.DersAdi.Trim();
        course.AcademicYear = termParts.academicYear;
        course.Semester = termParts.semester;
        course.Kredi = request.Kredi ?? "";
        course.Akts = request.Akts ?? "";
        course.Bolum = request.Bolum ?? "Bilgisayar Mühendisliği";

        if (request.Degerlendirmeler != null)
            course.DegerlendirmelerJson = JsonSerializer.Serialize(request.Degerlendirmeler);

        await _context.SaveChangesAsync();
        return Ok(ToFrontendCourse(course, request));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteCourse(int id)
    {
        var course = await _context.Courses.FindAsync(id);
        if (course == null)
            return NotFound("Ders bulunamadı.");

        _context.Courses.Remove(course);
        await _context.SaveChangesAsync();
        return NoContent();
    }

    private static object ToFrontendCourse(Course course, CourseRequest request) => new
    {
        id = course.Id,
        dersKodu = course.CourseCode,
        dersAdi = course.CourseName,
        kredi = course.Kredi,
        akts = course.Akts,
        bolum = course.Bolum,
        donem = request.Donem,
        hoca = request.Hoca ?? "",
        ogrenciler = request.Ogrenciler ?? new List<object>(),
        degerlendirmeler = request.Degerlendirmeler ?? new List<object>()
    };

    private static (string academicYear, string semester) SplitTerm(string? donem)
    {
        if (string.IsNullOrWhiteSpace(donem))
            return ("2025-2026", "Bahar");

        var parts = donem.Trim().Split(' ');
        return parts.Length >= 2 ? (parts[0], parts[1]) : ("2025-2026", donem);
    }
}

public class CourseRequest
{
    public string DersKodu { get; set; } = string.Empty;
    public string DersAdi { get; set; } = string.Empty;
    public string? Kredi { get; set; }
    public string? Akts { get; set; }
    public string? Bolum { get; set; }
    public string? Donem { get; set; }
    public string? Hoca { get; set; }
    public List<object>? Ogrenciler { get; set; }
    public List<object>? Degerlendirmeler { get; set; }
}
