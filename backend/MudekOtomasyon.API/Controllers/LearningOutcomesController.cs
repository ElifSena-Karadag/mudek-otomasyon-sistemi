using Microsoft.AspNetCore.Mvc;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Services;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LearningOutcomesController : ControllerBase
{
    private readonly ILearningOutcomeService _service;

    public LearningOutcomesController(ILearningOutcomeService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<LearningOutcomeDto>>> GetAll()
    {
        var result = await _service.GetAllAsync();
        return Ok(result);
    }

    [HttpGet("course/{courseId}")]
    public async Task<ActionResult<IEnumerable<LearningOutcomeDto>>> GetByCourseId(int courseId)
    {
        var result = await _service.GetByCourseIdAsync(courseId);
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<LearningOutcomeDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        if (result == null) return NotFound();
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<LearningOutcomeDto>> Create(CreateLearningOutcomeDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult> Update(int id, UpdateLearningOutcomeDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        if (!result) return NotFound();
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<ActionResult> Delete(int id)
    {
        var result = await _service.DeleteAsync(id);
        if (!result) return NotFound();
        return NoContent();
    }
}

