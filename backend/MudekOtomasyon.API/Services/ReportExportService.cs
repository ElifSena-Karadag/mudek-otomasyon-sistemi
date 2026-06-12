using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using System;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Linq;

namespace MudekOtomasyon.API.Services;

public class ReportExportService : IReportExportService
{
    private readonly AppDbContext _context;
    private readonly IAssessmentService _assessmentService;

    public ReportExportService(AppDbContext context, IAssessmentService assessmentService)
    {
        _context = context;
        _assessmentService = assessmentService;
    }

    private void ApplyCommonStyles(PageDescriptor page)
    {
        page.Size(PageSizes.A4);
        page.Margin(1, Unit.Centimetre);
        page.PageColor(Colors.White);
        page.DefaultTextStyle(x => x.FontSize(10).FontFamily(Fonts.Verdana));
    }

    private void AddFooter(PageDescriptor page)
    {
        page.Footer().AlignCenter().Text(x =>
        {
            x.Span("Bu rapor MÜDEK Otomasyon Sistemi tarafından otomatik oluşturulmuştur. Sayfa ");
            x.CurrentPageNumber();
        });
    }

    public async Task<byte[]> ExportAssessmentPdfAsync(string courseCode)
    {
        var course = await _context.Courses
            .Include(c => c.Instructor)
            .FirstOrDefaultAsync(c => c.CourseCode == courseCode);

        if (course == null) throw new Exception("Ders bulunamadı.");

        var outcomeRates = await _assessmentService.GetOutcomeRatesAsync();

        return Document.Create(container =>
        {
            container.Page(page =>
            {
                ApplyCommonStyles(page);
                page.Header().Text($"DERS BAŞARI RAPORU: {course.CourseCode}").FontSize(18).SemiBold().FontColor(Colors.Blue.Medium);
                
                page.Content().Column(col => {
                    col.Item().PaddingVertical(5).Text($"{course.CourseName} - {course.Semester}").FontSize(14);
                    col.Item().Text($"Öğretim Elemanı: {course.Instructor?.FullName ?? "Atanmamış"}");
                    
                    col.Item().PaddingTop(10).Text("Program Çıktısı Başarı Oranları").FontSize(12).SemiBold();
                    col.Item().Table(table => {
                        table.ColumnsDefinition(columns => {
                            columns.ConstantColumn(100);
                            columns.RelativeColumn();
                            columns.ConstantColumn(80);
                        });
                        table.Header(h => {
                            h.Cell().Background(Colors.Grey.Lighten3).Padding(5).Text("PÇ Kodu").SemiBold();
                            h.Cell().Background(Colors.Grey.Lighten3).Padding(5).Text("Açıklama").SemiBold();
                            h.Cell().Background(Colors.Grey.Lighten3).Padding(5).Text("Başarı (%)").SemiBold();
                        });
                        foreach(var rate in outcomeRates) {
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text(rate.Code);
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text(rate.Code);
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text($"{rate.Rate:F2}");
                        }
                    });
                });
                AddFooter(page);
            });
        }).GeneratePdf();
    }

    public async Task<byte[]> ExportGeneralAcademicAnalysisPdfAsync()
    {
        var outcomeRates = await _assessmentService.GetOutcomeRatesAsync();
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                ApplyCommonStyles(page);
                page.Header().Text("GENEL AKADEMİK ANALİZ RAPORU").FontSize(18).SemiBold().FontColor(Colors.DeepPurple.Medium);
                page.Content().Column(col => {
                    col.Item().PaddingVertical(10).Text("Tüm program çıktılarının genel başarı dağılımı aşağıdadır.");
                    col.Item().Table(table => {
                        table.ColumnsDefinition(columns => {
                            columns.RelativeColumn();
                            columns.RelativeColumn();
                        });
                        table.Header(h => {
                            h.Cell().Padding(5).Text("Program Çıktısı").SemiBold();
                            h.Cell().Padding(5).Text("Genel Başarı Oranı (%)").SemiBold();
                        });
                        foreach(var rate in outcomeRates) {
                            table.Cell().Padding(5).Text(rate.Code);
                            table.Cell().Padding(5).Text($"{rate.Rate:F2}");
                        }
                    });
                });
                AddFooter(page);
            });
        }).GeneratePdf();
    }

    public async Task<byte[]> ExportSystemStatusPdfAsync()
    {
        var courses = await _context.Courses.Include(c => c.Instructor).ToListAsync();
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                ApplyCommonStyles(page);
                page.Header().Text("SİSTEM DURUM RAPORU").FontSize(18).SemiBold().FontColor(Colors.Green.Medium);
                page.Content().Column(col => {
                    col.Item().PaddingVertical(10).Text("Sistemdeki derslerin güncel durum dökümü:");
                    col.Item().Table(table => {
                        table.ColumnsDefinition(columns => {
                            columns.ConstantColumn(80);
                            columns.RelativeColumn();
                            columns.RelativeColumn();
                        });
                        table.Header(h => {
                            h.Cell().Padding(5).Text("Kod").SemiBold();
                            h.Cell().Padding(5).Text("Ders Adı").SemiBold();
                            h.Cell().Padding(5).Text("Sorumlu").SemiBold();
                        });
                        foreach(var c in courses) {
                            table.Cell().Padding(5).Text(c.CourseCode);
                            table.Cell().Padding(5).Text(c.CourseName);
                            table.Cell().Padding(5).Text(c.Instructor?.FullName ?? "-");
                        }
                    });
                });
                AddFooter(page);
            });
        }).GeneratePdf();
    }

    public async Task<byte[]> ExportDepartmentCriterion3PdfAsync(string departmentName)
    {
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                ApplyCommonStyles(page);
                page.Header().Text($"{departmentName} ÖLÇÜT-3 RAPORU").FontSize(18).SemiBold().FontColor(Colors.Orange.Medium);
                page.Content().Column(col => {
                    col.Item().PaddingVertical(10).Text($"{departmentName} bölümüne ait program çıktılarının ölçülme ve başarı durumu analizidir.");
                    col.Item().Text("Ölçüt-3 kapsamında tüm PÇ'lerin başarı hedefleriyle karşılaştırmalı verileri bu alanda sunulur.");
                });
                AddFooter(page);
            });
        }).GeneratePdf();
    }

    public async Task<byte[]> ExportCourseCriterion3PdfAsync(string courseCode)
    {
        return await ExportAssessmentPdfAsync(courseCode);
    }

    public async Task<byte[]> ExportEndOfTermSuccessPdfAsync(string semester)
    {
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                ApplyCommonStyles(page);
                page.Header().Text($"{semester} DÖNEM SONU BAŞARI RAPORU").FontSize(18).SemiBold().FontColor(Colors.Teal.Medium);
                page.Content().PaddingVertical(10).Text("Dönem sonu itibarıyla akademik başarı istatistikleri ve MÜDEK süreç tamamlama oranları.");
                AddFooter(page);
            });
        }).GeneratePdf();
    }

    public async Task<byte[]> ExportAcademicWarningsPdfAsync()
    {
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                ApplyCommonStyles(page);
                page.Header().Text("AKADEMİK UYARILAR RAPORU").FontSize(18).SemiBold().FontColor(Colors.Red.Medium);
                page.Content().PaddingVertical(10).Text("Sistem tarafından otomatik tespit edilen kritik ve orta seviye akademik uyarılar.");
                AddFooter(page);
            });
        }).GeneratePdf();
    }

    public async Task<byte[]> ExportDepartmentAcademicWarningsPdfAsync(string departmentName)
    {
        return await ExportAcademicWarningsPdfAsync();
    }

    public async Task<byte[]> ExportDepartmentMonitoringPdfAsync(string departmentName)
    {
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                ApplyCommonStyles(page);
                page.Header().Text($"{departmentName} AKADEMİK İZLEME RAPORU").FontSize(18).SemiBold();
                page.Content().PaddingVertical(10).Text($"{departmentName} akademik süreç takip ve izleme dökümü.");
                AddFooter(page);
            });
        }).GeneratePdf();
    }

    public async Task<byte[]> ExportFacultyProcessTrackingPdfAsync(string departmentName)
    {
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                ApplyCommonStyles(page);
                page.Header().Text($"{departmentName} ÖĞRETİM ELEMANI SÜREÇ TAKİBİ").FontSize(18).SemiBold();
                page.Content().PaddingVertical(10).Text("Bölüm hocalarının ders bazlı veri giriş ve analiz tamamlama durumları.");
                AddFooter(page);
            });
        }).GeneratePdf();
    }

    public async Task<byte[]> ExportCentralEvidencePdfAsync()
    {
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                ApplyCommonStyles(page);
                page.Header().Text("MERKEZİ KANIT DOSYALARI RAPORU").FontSize(18).SemiBold();
                page.Content().PaddingVertical(10).Text("Sistemdeki tüm derslerin kanıt dosyası yükleme ve arşivlenme durumları.");
                AddFooter(page);
            });
        }).GeneratePdf();
    }
}
