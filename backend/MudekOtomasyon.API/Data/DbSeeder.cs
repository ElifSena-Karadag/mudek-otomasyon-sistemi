using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db, IWebHostEnvironment env)
    {
        var jsonPath = Path.GetFullPath(Path.Combine(
            env.ContentRootPath, "..", "..", "backend-test", "db.json"));

        if (!File.Exists(jsonPath))
        {
            await SeedMinimalAsync(db);
            return;
        }

        var json = await File.ReadAllTextAsync(jsonPath);
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;

        // 1. USERS
        if (!await db.Users.AnyAsync() && root.TryGetProperty("users", out var usersEl))
        {
            foreach (var u in usersEl.EnumerateArray())
            {
                var email = u.GetProperty("email").GetString()!.Trim().ToLower();
                if (await db.Users.AnyAsync(x => x.Email == email)) continue;

                db.Users.Add(new User
                {
                    FullName = u.GetProperty("adSoyad").GetString()!,
                    Email = email,
                    Role = MapRole(u.GetProperty("rol").GetString()!),
                    Bolum = u.TryGetProperty("bolum", out var bolEl) ? bolEl.GetString() ?? "" : "",
                    Durum = u.TryGetProperty("durum", out var durEl) ? durEl.GetString() ?? "Aktif" : "Aktif",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"),
                    CreatedAt = DateTime.UtcNow
                });
            }
            await db.SaveChangesAsync();
        }

        // 2. DEPARTMENTS
        if (!await db.Departments.AnyAsync() && root.TryGetProperty("departments", out var deptEl))
        {
            foreach (var d in deptEl.EnumerateArray())
            {
                db.Departments.Add(new Department
                {
                    Fakulte = d.GetProperty("fakulte").GetString() ?? "Mühendislik Fakültesi",
                    Bolum = d.GetProperty("bolum").GetString()!,
                    EgitimDili = d.GetProperty("egitimDili").GetString()!,
                    Peo = d.TryGetProperty("peo", out var peo) ? peo.GetString() ?? "" : ""
                });
            }
            await db.SaveChangesAsync();
        }

        // 3. BASARI HEDEFLERI
        if (!await db.BasariHedefleri.AnyAsync() && root.TryGetProperty("basariHedefleri", out var bhEl))
        {
            foreach (var b in bhEl.EnumerateArray())
            {
                var pcler = b.TryGetProperty("ilgiliPcler", out var arr)
                    ? string.Join(",", arr.EnumerateArray().Select(x => x.GetString()))
                    : "";
                db.BasariHedefleri.Add(new BasariHedefi
                {
                    Kod = b.GetProperty("kod").GetString()!,
                    Aciklama = b.GetProperty("aciklama").GetString()!,
                    IlgiliPcler = pcler,
                    Basari = b.TryGetProperty("basari", out var bas) ? bas.GetString() ?? "Hesaplanacak" : "Hesaplanacak"
                });
            }
            await db.SaveChangesAsync();
        }

        // 4. COURSES + STUDENTS — ID'ler korunarak eklenir
        if (!await db.Courses.AnyAsync() && root.TryGetProperty("courses", out var coursesEl))
        {
            foreach (var c in coursesEl.EnumerateArray())
            {
                var courseId = c.TryGetProperty("id", out var idEl) ? idEl.GetInt32() : 0;
                var donem = c.TryGetProperty("donem", out var donemEl) ? donemEl.GetString() ?? "2025-2026 Bahar" : "2025-2026 Bahar";
                var parts = donem.Split(' ', 2);
                var courseCode = c.GetProperty("dersKodu").GetString()!.Trim().ToUpper();
                var courseName = c.GetProperty("dersAdi").GetString()!;
                var academicYear = parts.Length > 0 ? parts[0] : "2025-2026";
                var semester = parts.Length > 1 ? parts[1] : "Bahar";
                var kredi = c.TryGetProperty("kredi", out var k) ? k.GetString() ?? "" : "";
                var akts = c.TryGetProperty("akts", out var a) ? a.GetString() ?? "" : "";
                var bolum = c.TryGetProperty("bolum", out var bol) ? bol.GetString() ?? "" : "";
                int? instructorId = null;
                if (c.TryGetProperty("instructorId", out var instrEl) && instrEl.ValueKind != JsonValueKind.Null)
                    instructorId = instrEl.GetInt32();

                string? degJson = null;
                if (c.TryGetProperty("degerlendirmeler", out var degEl) && degEl.ValueKind == JsonValueKind.Array)
                    degJson = degEl.GetRawText();

                if (courseId > 0)
                {
                    await db.Database.ExecuteSqlRawAsync(
                        "INSERT IGNORE INTO `Courses` (`Id`,`CourseCode`,`CourseName`,`AcademicYear`,`Semester`,`Kredi`,`Akts`,`Bolum`,`InstructorId`,`DegerlendirmelerJson`) VALUES ({0},{1},{2},{3},{4},{5},{6},{7},{8},{9})",
                        courseId, courseCode, courseName, academicYear, semester, kredi, akts, bolum, (object?)instructorId, (object?)degJson);
                }
                else
                {
                    var course = new Course { CourseCode = courseCode, CourseName = courseName, AcademicYear = academicYear, Semester = semester, Kredi = kredi, Akts = akts, Bolum = bolum, InstructorId = instructorId };
                    db.Courses.Add(course);
                    await db.SaveChangesAsync();
                    courseId = course.Id;
                }

                if (c.TryGetProperty("ogrenciler", out var ogEl))
                {
                    foreach (var o in ogEl.EnumerateArray())
                    {
                        await db.Database.ExecuteSqlRawAsync(
                            "INSERT IGNORE INTO `Students` (`CourseId`,`OgrenciNo`,`AdSoyad`) VALUES ({0},{1},{2})",
                            courseId, o.GetProperty("ogrenciNo").GetString()!, o.GetProperty("adSoyad").GetString()!);
                    }
                }
            }
            await db.SaveChangesAsync();
        }

        // 5. LEARNING OUTCOMES — ID'ler korunarak eklenir
        if (!await db.LearningOutcomes.AnyAsync() && root.TryGetProperty("learningOutcomes", out var loEl))
        {
            foreach (var lo in loEl.EnumerateArray())
            {
                await db.Database.ExecuteSqlRawAsync(
                    "INSERT IGNORE INTO `LearningOutcomes` (`Id`,`CourseId`,`Code`,`Description`) VALUES ({0},{1},{2},{3})",
                    lo.GetProperty("id").GetInt32(),
                    lo.GetProperty("courseId").GetInt32(),
                    lo.GetProperty("code").GetString()!,
                    lo.GetProperty("description").GetString()!);
            }
            await db.SaveChangesAsync();
        }

        // 6. OUTCOME MAPPINGS — ID'ler korunarak eklenir
        if (!await db.OutcomeMappings.AnyAsync() && root.TryGetProperty("outcomeMappings", out var omEl))
        {
            foreach (var om in omEl.EnumerateArray())
            {
                await db.Database.ExecuteSqlRawAsync(
                    "INSERT IGNORE INTO `OutcomeMappings` (`Id`,`PcId`,`OcId`,`CorrelationLevel`) VALUES ({0},{1},{2},{3})",
                    om.GetProperty("id").GetInt32(),
                    om.GetProperty("pcId").GetInt32(),
                    om.GetProperty("ocId").GetInt32(),
                    om.GetProperty("correlationLevel").GetInt32());
            }
            await db.SaveChangesAsync();
        }

        // 7. EVALUATIONS — ID'ler korunarak eklenir
        if (!await db.Evaluations.AnyAsync() && root.TryGetProperty("evaluations", out var evEl))
        {
            foreach (var ev in evEl.EnumerateArray())
            {
                var rate = ev.TryGetProperty("attainmentRate", out var rateEl) && rateEl.ValueKind != JsonValueKind.Null
                    ? (object?)rateEl.GetDecimal() : null;
                var rawData = ev.TryGetProperty("rawData", out var rawEl) && rawEl.ValueKind != JsonValueKind.Null
                    ? (object?)rawEl.GetString()! : null;
                var calcDate = ev.TryGetProperty("calculationDate", out var dateEl)
                    ? DateTime.Parse(dateEl.GetString()!) : DateTime.UtcNow;

                await db.Database.ExecuteSqlRawAsync(
                    "INSERT IGNORE INTO `Evaluations` (`Id`,`OcId`,`AttainmentRate`,`CalculationDate`,`RawData`) VALUES ({0},{1},{2},{3},{4})",
                    ev.GetProperty("id").GetInt32(),
                    ev.GetProperty("ocId").GetInt32(),
                    rate, calcDate, rawData);
            }
            await db.SaveChangesAsync();
        }

        // 8. PUKO CYCLES — ID'ler korunarak eklenir
        if (!await db.PukoCycles.AnyAsync() && root.TryGetProperty("pukoCycles", out var pukoEl))
        {
            foreach (var p in pukoEl.EnumerateArray())
            {
                object? impDate = null;
                if (p.TryGetProperty("improvementDate", out var dateEl) && dateEl.ValueKind != JsonValueKind.Null)
                    impDate = DateOnly.Parse(dateEl.GetString()!);

                await db.Database.ExecuteSqlRawAsync(
                    "INSERT IGNORE INTO `PukoCycle` (`Id`,`CourseId`,`ProblemDefinition`,`ActionPlan`,`Status`,`ImprovementDate`) VALUES ({0},{1},{2},{3},{4},{5})",
                    p.GetProperty("id").GetInt32(),
                    p.GetProperty("courseId").GetInt32(),
                    p.GetProperty("problemDefinition").GetString()!,
                    p.GetProperty("actionPlan").GetString()!,
                    p.TryGetProperty("status", out var st) ? st.GetString() ?? "Tespit Edildi" : "Tespit Edildi",
                    impDate);
            }
            await db.SaveChangesAsync();
        }

        // 9. SURVEYS — ID'ler korunarak eklenir
        if (!await db.Surveys.AnyAsync() && root.TryGetProperty("surveys", out var survEl))
        {
            foreach (var s in survEl.EnumerateArray())
            {
                object? desc = null;
                if (s.TryGetProperty("description", out var descEl) && descEl.ValueKind != JsonValueKind.Null)
                    desc = descEl.GetString()!;
                var createdAt = s.TryGetProperty("createdAt", out var caEl)
                    ? DateTime.Parse(caEl.GetString()!) : DateTime.UtcNow;

                await db.Database.ExecuteSqlRawAsync(
                    "INSERT IGNORE INTO `Surveys` (`Id`,`Title`,`Description`,`CreatedAt`) VALUES ({0},{1},{2},{3})",
                    s.GetProperty("id").GetInt32(),
                    s.GetProperty("title").GetString()!,
                    desc, createdAt);
            }
            await db.SaveChangesAsync();
        }

    }

    private static async Task SeedMinimalAsync(AppDbContext db)
    {
        if (!await db.Users.AnyAsync())
        {
            db.Users.AddRange(
                new User { FullName = "Admin", Email = "admin@mudek.edu.tr", Role = Roles.SuperAdmin, Bolum = "Bilgisayar Mühendisliği", Durum = "Aktif", PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"), CreatedAt = DateTime.UtcNow },
                new User { FullName = "Nursena Baygin", Email = "nursena.baygin@mudek.edu.tr", Role = Roles.Instructor, Bolum = "Bilgisayar Mühendisliği", Durum = "Aktif", PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"), CreatedAt = DateTime.UtcNow },
                new User { FullName = "Mehmet Baygin", Email = "mehmet.baygin@mudek.edu.tr", Role = Roles.Instructor, Bolum = "Bilgisayar Mühendisliği", Durum = "Aktif", PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"), CreatedAt = DateTime.UtcNow }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.ProgramOutcomes.AnyAsync())
        {
            db.ProgramOutcomes.AddRange(
                new ProgramOutcome { Code = "PÇ1", Description = "Matematik, fen bilimleri ve mühendislik bilgisini uygulama becerisi" },
                new ProgramOutcome { Code = "PÇ2", Description = "Deney tasarlama, analiz etme becerisi" },
                new ProgramOutcome { Code = "PÇ3", Description = "Karmaşık mühendislik problemlerini çözme becerisi" },
                new ProgramOutcome { Code = "PÇ4", Description = "Modern teknik ve araçları kullanma becerisi" },
                new ProgramOutcome { Code = "PÇ5", Description = "Disiplinler arası takım çalışması becerisi" },
                new ProgramOutcome { Code = "PÇ6", Description = "Mesleki ve etik sorumluluk bilinci" },
                new ProgramOutcome { Code = "PÇ7", Description = "Etkin iletişim kurma becerisi" },
                new ProgramOutcome { Code = "PÇ8", Description = "Yaşam boyu öğrenme bilinci" },
                new ProgramOutcome { Code = "PÇ9", Description = "Mühendislik uygulamalarının toplumsal etkileri hakkında farkındalık" },
                new ProgramOutcome { Code = "PÇ10", Description = "Proje yönetimi ve risk yönetimi bilgisi" },
                new ProgramOutcome { Code = "PÇ11", Description = "Çağın mühendislik sorunları hakkında farkındalık" }
            );
            await db.SaveChangesAsync();
        }
    }

    private static string MapRole(string rol) => rol switch
    {
        "Süper Admin" => Roles.SuperAdmin,
        "Bölüm Koordinatörü" => Roles.Coordinator,
        "Ders Hocası" => Roles.Instructor,
        _ => Roles.Instructor
    };
}
