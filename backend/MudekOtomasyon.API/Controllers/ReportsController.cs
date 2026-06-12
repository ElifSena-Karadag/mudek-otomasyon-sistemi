using Microsoft.AspNetCore.Mvc;
using MudekOtomasyon.API.Services;
using Microsoft.AspNetCore.Authorization;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ReportsController : ControllerBase
{
    private readonly IReportExportService _reportService;

    public ReportsController(IReportExportService reportService)
    {
        _reportService = reportService;
    }

    [HttpGet("general-academic-analysis")]
    public async Task<IActionResult> ExportGeneralAcademicAnalysis()
    {
        var pdfBytes = await _reportService.ExportGeneralAcademicAnalysisPdfAsync();
        return File(pdfBytes, "application/pdf", "Genel_Akademik_Analiz_Raporu.pdf");
    }

    [HttpGet("system-status")]
    public async Task<IActionResult> ExportSystemStatus()
    {
        var pdfBytes = await _reportService.ExportSystemStatusPdfAsync();
        return File(pdfBytes, "application/pdf", "Sistem_Durum_Raporu.pdf");
    }

    [HttpGet("department-criterion3")]
    public async Task<IActionResult> ExportDepartmentCriterion3([FromQuery] string departmentName)
    {
        var pdfBytes = await _reportService.ExportDepartmentCriterion3PdfAsync(departmentName);
        return File(pdfBytes, "application/pdf", $"{departmentName}_Olcut3_Raporu.pdf");
    }

    [HttpGet("course-criterion3")]
    public async Task<IActionResult> ExportCourseCriterion3([FromQuery] string courseCode)
    {
        var pdfBytes = await _reportService.ExportCourseCriterion3PdfAsync(courseCode);
        return File(pdfBytes, "application/pdf", $"{courseCode}_Olcut3_Analiz_Raporu.pdf");
    }

    [HttpGet("end-of-term")]
    public async Task<IActionResult> ExportEndOfTermSuccess([FromQuery] string semester)
    {
        var pdfBytes = await _reportService.ExportEndOfTermSuccessPdfAsync(semester);
        return File(pdfBytes, "application/pdf", $"{semester}_Donem_Sonu_Basari_Raporu.pdf");
    }

    [HttpGet("academic-warnings")]
    public async Task<IActionResult> ExportAcademicWarnings()
    {
        var pdfBytes = await _reportService.ExportAcademicWarningsPdfAsync();
        return File(pdfBytes, "application/pdf", "Akademik_Uyarilar_Raporu.pdf");
    }

    [HttpGet("department-academic-warnings")]
    public async Task<IActionResult> ExportDepartmentAcademicWarnings([FromQuery] string departmentName)
    {
        var pdfBytes = await _reportService.ExportDepartmentAcademicWarningsPdfAsync(departmentName);
        return File(pdfBytes, "application/pdf", $"{departmentName}_Akademik_Uyarilar_Raporu.pdf");
    }

    [HttpGet("department-monitoring")]
    public async Task<IActionResult> ExportDepartmentMonitoring([FromQuery] string departmentName)
    {
        var pdfBytes = await _reportService.ExportDepartmentMonitoringPdfAsync(departmentName);
        return File(pdfBytes, "application/pdf", $"{departmentName}_Akademik_Izleme_Raporu.pdf");
    }

    [HttpGet("faculty-process-tracking")]
    public async Task<IActionResult> ExportFacultyProcessTracking([FromQuery] string departmentName)
    {
        var pdfBytes = await _reportService.ExportFacultyProcessTrackingPdfAsync(departmentName);
        return File(pdfBytes, "application/pdf", $"{departmentName}_Ogretim_Elemani_Surec_Takibi.pdf");
    }

    [HttpGet("central-evidence")]
    public async Task<IActionResult> ExportCentralEvidence()
    {
        var pdfBytes = await _reportService.ExportCentralEvidencePdfAsync();
        return File(pdfBytes, "application/pdf", "Merkezi_Kanit_Dosyalari_Raporu.pdf");
    }
}
