namespace MudekOtomasyon.API.DTOs;

public class PcSonucDto
{
    public string PcKodu { get; set; } = "";
    public string PcAciklama { get; set; } = "";
    public double? Oran { get; set; }
    public bool Tamamlandi { get; set; }
}

public class OcSonucDto
{
    public string OcKodu { get; set; } = "";
    public string OcAciklama { get; set; } = "";
    public double? Oran { get; set; }
    public bool Tamamlandi { get; set; }
    public List<string> IlgiliPcler { get; set; } = new();
}

public class PukoDongusuDto
{
    public string ProblemTanimi { get; set; } = "";
    public string EylemPlani { get; set; } = "";
    public string Durum { get; set; } = "";
    public string? IyilestirmeTarihi { get; set; }
}

public class OgrenciKarneDto
{
    public int StudentId { get; set; }
    public string OgrenciNo { get; set; } = "";
    public string AdSoyad { get; set; } = "";
    public int CourseId { get; set; }
    public string CourseCode { get; set; } = "";
    public string CourseName { get; set; } = "";
    public string Bolum { get; set; } = "";
    public List<PcSonucDto> PcSonuclari { get; set; } = new();
    public List<OcSonucDto> OcSonuclari { get; set; } = new();
    public double GenelBasari { get; set; }
    public bool MezuniyetUygun { get; set; }
    public int TamamlananPcSayisi { get; set; }
    public int ToplamPcSayisi { get; set; }
    public List<PukoDongusuDto> PukoDongusu { get; set; } = new();
}
