using Microsoft.AspNetCore.Mvc;
using MudekOtomasyon.API.Models;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Services;

namespace MudekOtomasyon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PukoController : ControllerBase
{
    private readonly IPukoService _pukoService;

    public PukoController(IPukoService pukoService)
    {
        _pukoService = pukoService;
    }

    // Listeleme
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ImprovementAction>>> GetAll()
    {
        var actions = await _pukoService.GetAllAsync();
        return Ok(actions);
    }

    // Ekleme
    [HttpPost]
    public async Task<ActionResult<ImprovementAction>> Create([FromBody] ImprovementActionDto dto)
    {
        if (dto == null) return BadRequest("Geçersiz veri.");
        var action = await _pukoService.CreateAsync(dto);
        return Ok(action);
    }

    // Güncelleme
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] ImprovementActionDto dto)
    {
        var result = await _pukoService.UpdateAsync(id, dto);
        if (!result) return NotFound($"{id} numaralı kayıt bulunamadı.");
        
        return Ok(new { message = "Kayıt başarıyla güncellendi." });
    }

    // Silme
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _pukoService.DeleteAsync(id);
        if (!result) return NotFound($"{id} numaralı kayıt bulunamadı.");

        return Ok(new { message = "Kayıt başarıyla silindi." });
    }
}