using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Services;

public class StudentTranscriptService : IStudentTranscriptService
{
    private readonly AppDbContext _context;
    private const double BasariEsigi = 60.0;

    public StudentTranscriptService(AppDbContext context) => _context = context;

    public async Task<List<OgrenciKarneDto>> GetCourseKarneleriAsync(int courseId)
    {
        var course = await LoadCourseWithDetailsAsync(courseId);
        if (course == null) return new List<OgrenciKarneDto>();

        var programOutcomes = await _context.ProgramOutcomes.AsNoTracking().ToListAsync();
        var assessments = ParseAssessments(course.DegerlendirmelerJson);

        return course.Students
            .Select(s => BuildKarne(s, course, assessments, programOutcomes))
            .ToList();
    }

    public async Task<OgrenciKarneDto?> GetStudentKarneAsync(int studentId)
    {
        var student = await _context.Students
            .AsNoTracking()
            .Include(s => s.Course)
            .FirstOrDefaultAsync(s => s.Id == studentId);

        if (student?.Course == null) return null;

        var course = await LoadCourseWithDetailsAsync(student.Course.Id);
        if (course == null) return null;

        var programOutcomes = await _context.ProgramOutcomes.AsNoTracking().ToListAsync();
        var assessments = ParseAssessments(course.DegerlendirmelerJson);

        return BuildKarne(student, course, assessments, programOutcomes);
    }

    private async Task<Course?> LoadCourseWithDetailsAsync(int courseId)
    {
        return await _context.Courses
            .AsNoTracking()
            .Include(c => c.Students)
            .Include(c => c.LearningOutcomes)
                .ThenInclude(lo => lo.OutcomeMappings)
                    .ThenInclude(om => om.ProgramOutcome)
            .Include(c => c.PukoCycles)
            .FirstOrDefaultAsync(c => c.Id == courseId);
    }

    private OgrenciKarneDto BuildKarne(
        Student student,
        Course course,
        List<AssessmentData> assessments,
        List<ProgramOutcome> allProgramOutcomes)
    {
        var studentKey = student.Id.ToString();

        // Her PÇ için ağırlıklı toplam hesapla
        var pcWeightedSum = new Dictionary<string, double>();
        var pcTotalWeight = new Dictionary<string, double>();

        foreach (var a in assessments)
        {
            // agirlik null/0 gelirse tüm sınavları eşit ağırlıkla değerlendir
            double agirlik = a.Agirlik > 0 ? a.Agirlik : 1;

            // PÇ başına bu sınavdaki soruları grupla
            var pcSorular = new Dictionary<string, List<SoruData>>();
            foreach (var soru in a.Sorular)
            {
                foreach (var pc in soru.PcKodlari)
                {
                    var key = NormalizePc(pc);
                    if (!pcSorular.ContainsKey(key)) pcSorular[key] = new();
                    pcSorular[key].Add(soru);
                }
            }

            var notlar = a.Notlar.GetValueOrDefault(studentKey) ?? new Dictionary<string, double>();

            foreach (var (pcKey, sorular) in pcSorular)
            {
                double maxPuan = sorular.Sum(s => s.Puan);
                if (maxPuan <= 0) continue;

                double ogrenciPuan = sorular.Sum(s =>
                    notlar.TryGetValue(s.Id, out var sc) ? sc : 0.0);

                double yuzde = ogrenciPuan / maxPuan * 100.0;

                if (!pcWeightedSum.ContainsKey(pcKey))
                {
                    pcWeightedSum[pcKey] = 0;
                    pcTotalWeight[pcKey] = 0;
                }

                pcWeightedSum[pcKey] += yuzde * agirlik;
                pcTotalWeight[pcKey] += agirlik;
            }
        }

        // PÇ sonuçları listesi (tüm 11 PÇ)
        var pcSonuclari = allProgramOutcomes.Select(po =>
        {
            var key = NormalizePc(po.Code);
            double? oran = null;

            if (pcWeightedSum.TryGetValue(key, out var ws) && pcTotalWeight[key] > 0)
                oran = Math.Round(ws / pcTotalWeight[key], 1);

            return new PcSonucDto
            {
                PcKodu = po.Code,
                PcAciklama = po.Description,
                Oran = oran,
                Tamamlandi = oran.HasValue && oran.Value >= BasariEsigi
            };
        }).ToList();

        // Tüm 11 PÇ üzerinden hesapla — skoru olmayan PÇ tamamlanmamış sayılır
        int tamamlanan = pcSonuclari.Count(p => p.Tamamlandi);
        int toplam = pcSonuclari.Count; // her zaman 11
        var skorluPcler = pcSonuclari.Where(p => p.Oran.HasValue).ToList();
        double genelBasari = skorluPcler.Any()
            ? Math.Round(skorluPcler.Average(p => p.Oran!.Value), 1)
            : 0;
        // Mezuniyet: tüm 11 PÇ tamamlanmış olmalı
        bool mezuniyetUygun = pcSonuclari.All(p => p.Tamamlandi);

        // ÖÇ sonuçları (ÖÇ-PÇ eşleştirmesine göre türetilir)
        var ocSonuclari = course.LearningOutcomes.Select(lo =>
        {
            var ilgiliPcKodlar = lo.OutcomeMappings
                .Where(om => om.CorrelationLevel > 0)
                .Select(om => om.ProgramOutcome.Code)
                .ToList();

            var pcOranlari = pcSonuclari
                .Where(p => ilgiliPcKodlar.Contains(p.PcKodu) && p.Oran.HasValue)
                .Select(p => p.Oran!.Value)
                .ToList();

            double? ocOran = pcOranlari.Any() ? Math.Round(pcOranlari.Average(), 1) : null;

            return new OcSonucDto
            {
                OcKodu = lo.Code,
                OcAciklama = lo.Description,
                Oran = ocOran,
                Tamamlandi = ocOran.HasValue && ocOran.Value >= BasariEsigi,
                IlgiliPcler = ilgiliPcKodlar
            };
        }).ToList();

        // PUKO döngüsü
        var pukoDongusu = course.PukoCycles.Select(p => new PukoDongusuDto
        {
            ProblemTanimi = p.ProblemDefinition,
            EylemPlani = p.ActionPlan,
            Durum = p.Status,
            IyilestirmeTarihi = p.ImprovementDate?.ToString("dd.MM.yyyy")
        }).ToList();

        return new OgrenciKarneDto
        {
            StudentId = student.Id,
            OgrenciNo = student.OgrenciNo,
            AdSoyad = student.AdSoyad,
            CourseId = course.Id,
            CourseCode = course.CourseCode,
            CourseName = course.CourseName,
            Bolum = course.Bolum,
            PcSonuclari = pcSonuclari,
            OcSonuclari = ocSonuclari,
            GenelBasari = genelBasari,
            MezuniyetUygun = mezuniyetUygun,
            TamamlananPcSayisi = tamamlanan,
            ToplamPcSayisi = toplam,
            PukoDongusu = pukoDongusu
        };
    }

    private static List<AssessmentData> ParseAssessments(string? json)
    {
        if (string.IsNullOrEmpty(json)) return new();

        try
        {
            var elements = JsonSerializer.Deserialize<List<JsonElement>>(json) ?? new();
            var result = new List<AssessmentData>();

            foreach (var el in elements)
            {
                var a = new AssessmentData();

                if (el.TryGetProperty("agirlik", out var agEl))
                {
                    if (agEl.ValueKind == JsonValueKind.Number)
                        a.Agirlik = agEl.GetDouble();
                    else if (agEl.ValueKind == JsonValueKind.String && double.TryParse(agEl.GetString(), out var agParsed))
                        a.Agirlik = agParsed;
                    // Null veya eksikse 0 kalır, BuildKarne içinde 1 olarak kullanılır
                }

                if (el.TryGetProperty("sorular", out var sorularEl) && sorularEl.ValueKind == JsonValueKind.Array)
                {
                    foreach (var soruEl in sorularEl.EnumerateArray())
                    {
                        var soru = new SoruData();

                        if (soruEl.TryGetProperty("id", out var idEl))
                            soru.Id = idEl.ValueKind == JsonValueKind.Number
                                ? idEl.GetInt64().ToString()
                                : idEl.GetString() ?? "";

                        // "puan" veya "maxPuan" — frontend her ikisini de kullanıyor
                        if (soruEl.TryGetProperty("maxPuan", out var maxPuanEl) && maxPuanEl.ValueKind == JsonValueKind.Number)
                            soru.Puan = maxPuanEl.GetDouble();
                        else if (soruEl.TryGetProperty("puan", out var puanEl) && puanEl.ValueKind == JsonValueKind.Number)
                            soru.Puan = puanEl.GetDouble();

                        if (soruEl.TryGetProperty("pcKatkilari", out var pcEl) && pcEl.ValueKind == JsonValueKind.Array)
                        {
                            foreach (var pcItem in pcEl.EnumerateArray())
                            {
                                if (pcItem.TryGetProperty("kod", out var kodEl))
                                    soru.PcKodlari.Add(kodEl.GetString() ?? "");
                            }
                        }

                        a.Sorular.Add(soru);
                    }
                }

                if (el.TryGetProperty("notlar", out var notlarEl) && notlarEl.ValueKind == JsonValueKind.Object)
                {
                    foreach (var studentEntry in notlarEl.EnumerateObject())
                    {
                        var scores = new Dictionary<string, double>();
                        if (studentEntry.Value.ValueKind == JsonValueKind.Object)
                        {
                            foreach (var qEntry in studentEntry.Value.EnumerateObject())
                            {
                                double score = qEntry.Value.ValueKind == JsonValueKind.Number
                                    ? qEntry.Value.GetDouble()
                                    : double.TryParse(qEntry.Value.GetString(), out var v) ? v : 0;

                                scores[qEntry.Name] = score;
                            }
                        }
                        a.Notlar[studentEntry.Name] = scores;
                    }
                }

                result.Add(a);
            }

            return result;
        }
        catch
        {
            return new();
        }
    }

    private static string NormalizePc(string kod) => kod.Replace("-", "").Trim();

    private class AssessmentData
    {
        public double Agirlik { get; set; }
        public List<SoruData> Sorular { get; set; } = new();
        public Dictionary<string, Dictionary<string, double>> Notlar { get; set; } = new();
    }

    private class SoruData
    {
        public string Id { get; set; } = "";
        public double Puan { get; set; }
        public List<string> PcKodlari { get; set; } = new();
    }
}
