using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MudekOtomasyon.API.Models;

public class Student
{
    [Key]
    public int Id { get; set; }

    [Required]
    public string OgrenciNo { get; set; } = string.Empty;

    [Required]
    public string AdSoyad { get; set; } = string.Empty;

    [Required]
    public int CourseId { get; set; }

    [ForeignKey(nameof(CourseId))]
    public Course? Course { get; set; }
}
