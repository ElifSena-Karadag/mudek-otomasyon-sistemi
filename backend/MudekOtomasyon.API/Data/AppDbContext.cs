using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Models;

namespace MudekOtomasyon.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options) { }

    // --- VERİTABANI TABLOLARI ---
    public DbSet<User> Users => Set<User>();
    public DbSet<Course> Courses => Set<Course>();
    public DbSet<ProgramOutcome> ProgramOutcomes => Set<ProgramOutcome>();
    public DbSet<LearningOutcome> LearningOutcomes => Set<LearningOutcome>();
    public DbSet<OutcomeMapping> OutcomeMappings => Set<OutcomeMapping>();
    public DbSet<Evaluation> Evaluations => Set<Evaluation>();
    public DbSet<PukoCycle> PukoCycles => Set<PukoCycle>();
    public DbSet<ImprovementAction> ImprovementActions => Set<ImprovementAction>();
    public DbSet<Survey> Surveys => Set<Survey>();
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Student> Students => Set<Student>();
    public DbSet<BasariHedefi> BasariHedefleri => Set<BasariHedefi>();
    public DbSet<EvidenceFile> EvidenceFiles => Set<EvidenceFile>();
    public DbSet<CourseEvidence> CourseEvidences => Set<CourseEvidence>();
    public DbSet<Log> Logs => Set<Log>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // --- ENUM VE KISITLAMALAR ---
        modelBuilder.Entity<User>().Property(u => u.Role).HasConversion<string>();
        modelBuilder.Entity<Course>().Property(c => c.Semester).HasConversion<string>();
        modelBuilder.Entity<CourseEvidence>().Property(e => e.Category).HasConversion<string>();
        modelBuilder.Entity<PukoCycle>().ToTable("PukoCycle");
        modelBuilder.Entity<PukoCycle>().Property(p => p.Status).HasConversion<string>();

        modelBuilder.Entity<Course>()
            .HasOne(c => c.Instructor)
            .WithMany()
            .HasForeignKey(c => c.InstructorId)
            .OnDelete(DeleteBehavior.SetNull);

        // OutcomeMapping: PcId + OcId unique olsun
        modelBuilder.Entity<OutcomeMapping>()
            .HasIndex(om => new { om.PcId, om.OcId })
            .IsUnique();

        // --- SEED DATA (Başlangıç Verileri) ---
        modelBuilder.Entity<ProgramOutcome>().HasData(
            new ProgramOutcome { Id = 1,  Code = "PÇ1",  Description = "Matematik, fen bilimleri ve mühendislik bilgisini uygulama becerisi" },
            new ProgramOutcome { Id = 2,  Code = "PÇ2",  Description = "Deney tasarlama, analiz etme becerisi" },
            new ProgramOutcome { Id = 3,  Code = "PÇ3",  Description = "Karmaşık mühendislik problemlerini çözme becerisi" },
            new ProgramOutcome { Id = 4,  Code = "PÇ4",  Description = "Modern teknik ve araçları kullanma becerisi" },
            new ProgramOutcome { Id = 5,  Code = "PÇ5",  Description = "Disiplinler arası takım çalışması becerisi" },
            new ProgramOutcome { Id = 6,  Code = "PÇ6",  Description = "Mesleki ve etik sorumluluk bilinci" },
            new ProgramOutcome { Id = 7,  Code = "PÇ7",  Description = "Etkin iletişim kurma becerisi" },
            new ProgramOutcome { Id = 8,  Code = "PÇ8",  Description = "Yaşam boyu öğrenme bilinci" },
            new ProgramOutcome { Id = 9,  Code = "PÇ9",  Description = "Mühendislik uygulamalarının toplumsal etkileri hakkında farkındalık" },
            new ProgramOutcome { Id = 10, Code = "PÇ10", Description = "Proje yönetimi ve risk yönetimi bilgisi" },
            new ProgramOutcome { Id = 11, Code = "PÇ11", Description = "Çağın mühendislik sorunları hakkında farkındalık" }
        );

    }
}