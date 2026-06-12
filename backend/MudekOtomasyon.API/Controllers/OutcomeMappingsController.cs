using Microsoft.AspNetCore.Mvc;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Services;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OutcomeMappingsController : ControllerBase
{
    private readonly IOutcomeMappingService _service;

    public OutcomeMappingsController(IOutcomeMappingService service)
    {
        _service = service;
    }

    [HttpGet("matrix/course/{courseId}")]
    public async Task<ActionResult<IEnumerable<OutcomeMappingDto>>> GetMatrixByCourseId(int courseId)
    {
        var result = await _service.GetMatrixByCourseIdAsync(courseId);
        return Ok(result);
    }

    [HttpPut("matrix/course/{courseId}/pc/{pcId}/oc/{ocId}")]
    public async Task<ActionResult> UpdateMappingLevel(int courseId, int pcId, int ocId, [FromBody] UpdateMappingLevelDto dto)
    {
        var result = await _service.UpdateMappingLevelAsync(courseId, pcId, ocId, dto.CorrelationLevel);
        if (!result) return NotFound("Mapping could not be created or updated. Make sure PC, OC, and Course exist.");
        
        return NoContent();
    }
}

