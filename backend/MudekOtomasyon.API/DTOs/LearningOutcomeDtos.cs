namespace MudekOtomasyon.API.DTOs;

public class LearningOutcomeDto
{
    public int Id { get; set; }
    public int CourseId { get; set; }
    public string Kod { get; set; } = null!;
    public string Aciklama { get; set; } = null!;
    public List<string> IlgiliPcler { get; set; } = new();
    public string Basari { get; set; } = "Hesaplanacak";
}

public class CreateLearningOutcomeDto
{
    public int CourseId { get; set; }
    public string Kod { get; set; } = null!;
    public string Aciklama { get; set; } = null!;
    public List<string> IlgiliPcler { get; set; } = new();
}

public class UpdateLearningOutcomeDto
{
    public string Kod { get; set; } = null!;
    public string Aciklama { get; set; } = null!;
    public List<string> IlgiliPcler { get; set; } = new();
}
