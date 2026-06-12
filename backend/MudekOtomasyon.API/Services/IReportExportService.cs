namespace MudekOtomasyon.API.Services;

public interface IReportExportService
{
    // Mevcut ders bazlı rapor
    Task<byte[]> ExportAssessmentPdfAsync(string courseCode);

    // Batch 1: Rapor Merkezi, Genel Akademik Analiz, Sistem Durum Merkezi
    Task<byte[]> ExportGeneralAcademicAnalysisPdfAsync();
    Task<byte[]> ExportSystemStatusPdfAsync();

    // Batch 2: Bölüm Ölçüt 3 Raporu, Ders Bazlı Ölçüt 3 Analizi, Dönem Sonu Başarı Raporu
    Task<byte[]> ExportDepartmentCriterion3PdfAsync(string departmentName);
    Task<byte[]> ExportCourseCriterion3PdfAsync(string courseCode);
    Task<byte[]> ExportEndOfTermSuccessPdfAsync(string semester);

    // Batch 3: Akademik Uyarılar, Bölüm Akademik Uyarılar, Bölüm Akademik İzleme Merkezi
    Task<byte[]> ExportAcademicWarningsPdfAsync();
    Task<byte[]> ExportDepartmentAcademicWarningsPdfAsync(string departmentName);
    Task<byte[]> ExportDepartmentMonitoringPdfAsync(string departmentName);

    // Batch 4: Bölüm Öğretim Elemanı Süreç Takibi, Merkezi Kanıt Dosyaları
    Task<byte[]> ExportFacultyProcessTrackingPdfAsync(string departmentName);
    Task<byte[]> ExportCentralEvidencePdfAsync();
}
