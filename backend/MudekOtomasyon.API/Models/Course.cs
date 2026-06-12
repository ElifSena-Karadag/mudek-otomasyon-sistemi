using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MudekOtomasyon.API.Models;

public class Course
{
    [Key]
    public int Id { get; set; }

    [Required, MaxLength(20)]
    public string CourseCode { get; set; } = null!;

    [Required, MaxLength(150)]
    public string CourseName { get; set; } = null!;

    [MaxLength(20)]
    public string? AcademicYear { get; set; }

    [Required]
    public string Semester { get; set; } = null!; // "Güz" | "Bahar" | "Yaz"

    public string Kredi { get; set; } = string.Empty;
    public string Akts { get; set; } = string.Empty;
    public string Bolum { get; set; } = "Bilgisayar Mühendisliği";

    public int? InstructorId { get; set; }

    [ForeignKey(nameof(InstructorId))]
    public User? Instructor { get; set; }

    [Column(TypeName = "json")]
    public string? DegerlendirmelerJson { get; set; }

    // Navigation
    public ICollection<LearningOutcome> LearningOutcomes { get; set; } = new List<LearningOutcome>();
    public ICollection<CourseEvidence> Evidences { get; set; } = new List<CourseEvidence>();
    public ICollection<PukoCycle> PukoCycles { get; set; } = new List<PukoCycle>();
    public ICollection<Student> Students { get; set; } = new List<Student>();
}
