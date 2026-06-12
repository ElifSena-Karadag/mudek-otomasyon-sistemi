using Microsoft.AspNetCore.Mvc;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Services;
using Microsoft.AspNetCore.Authorization;
using System.Threading.Tasks;
using System.Collections.Generic; // IEnumerable için gerekli kütüphane eklendi
using System; // Exception için gerekli kütüphane eklendi

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AssessmentController : ControllerBase
{
    private readonly IAssessmentService _service;
    private readonly IOutcomeMappingService _mappingService;
    private readonly IReportExportService _reportService;

    // Güncellendi: Rapor servisinin bağımlılık enjeksiyonu (Dependency Injection) buraya eklendi
    public AssessmentController(
        IAssessmentService service, 
        IOutcomeMappingService mappingService,
        IReportExportService reportService) 
    {
        _service = service;
        _mappingService = mappingService;
        _reportService = reportService;
    }

    // Yeni Eklendi: Kamuran'ın PDF raporu üreten endpoint'i
    [HttpGet("export-pdf")]
    public async Task<IActionResult> ExportPdf([FromQuery] string dersKodu)
    {
        try
        {
            var pdfBytes = await _reportService.ExportAssessmentPdfAsync(dersKodu);
            return File(pdfBytes, "application/pdf", $"{dersKodu}_Mudek_Raporu.pdf");
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("matrix")]
    public async Task<ActionResult<IEnumerable<OutcomeMappingDto>>> GetAllMatrix()
    {
        var result = await _mappingService.GetAllMatrixAsync();
        return Ok(result);
    }

    [HttpGet("program-outcomes")]
    public async Task<ActionResult<IEnumerable<ProgramOutcomeAssessmentDto>>> GetProgramOutcomesAssessment()
    {
        var result = await _service.GetProgramOutcomesAssessmentAsync();
        return Ok(result);
    }

    [HttpPost("evaluations")]
    public async Task<ActionResult<EvaluationDto>> CreateEvaluation([FromBody] CreateEvaluationDto dto)
    {
        var result = await _service.CreateEvaluationAsync(dto);
        return CreatedAtAction(nameof(GetProgramOutcomesAssessment), new { id = result.Id }, result);
    }

    [HttpDelete("program-outcomes/{id}")]
    public async Task<ActionResult> DeleteProgramOutcomeAssessment(int id)
    {
        var result = await _service.DeleteProgramOutcomeAssessmentAsync(id);
        if (!result) return NotFound("Program Outcome not found.");
        return NoContent();
    }

    [HttpGet("outcome-rates")]
    public async Task<ActionResult<IEnumerable<OutcomeRateDto>>> GetOutcomeRates()
    {
        var result = await _service.GetOutcomeRatesAsync();
        return Ok(result);
    }
}