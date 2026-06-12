using Microsoft.AspNetCore.Mvc;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Services;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/assessment/surveys")]
public class SurveysController : ControllerBase
{
    private readonly ISurveyService _service;

    public SurveysController(ISurveyService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<SurveyDto>>> GetAllSurveys()
    {
        var result = await _service.GetAllSurveysAsync();
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<SurveyDto>> GetSurveyById(int id)
    {
        var result = await _service.GetSurveyByIdAsync(id);
        if (result == null) return NotFound("Survey not found.");
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<SurveyDto>> CreateSurvey([FromBody] CreateSurveyDto dto)
    {
        var result = await _service.CreateSurveyAsync(dto);
        return CreatedAtAction(nameof(GetSurveyById), new { id = result.Id }, result);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<SurveyDto>> UpdateSurvey(int id, [FromBody] UpdateSurveyDto dto)
    {
        var result = await _service.UpdateSurveyAsync(id, dto);
        if (result == null) return NotFound("Survey not found.");
        return Ok(result);
    }

    [HttpDelete("{id}")]
    public async Task<ActionResult> DeleteSurvey(int id)
    {
        var result = await _service.DeleteSurveyAsync(id);
        if (!result) return NotFound("Survey not found.");
        return NoContent();
    }
}
