using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Services;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.IO;
using System.Linq;

namespace MudekOtomasyon.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ArchiveController : ControllerBase
    {
        private readonly IArchiveService _archiveService;

        public ArchiveController(IArchiveService archiveService)
        {
            _archiveService = archiveService;
        }

        // 1. POST /api/archive/upload
        [HttpPost("upload")]
        public async Task<IActionResult> Upload([FromForm] UploadDto uploadDto)
        {
            // 1. Kural: Boş Dosya Kontrolü
            if (uploadDto.File == null || uploadDto.File.Length == 0)
            {
                return BadRequest("Lütfen geçerli bir dosya seçiniz. Dosya boş olamaz.");
            }

            // 2. Kural: Maksimum 10MB Boyut Sınırı
            long maxFileSize = 10 * 1024 * 1024; 
            if (uploadDto.File.Length > maxFileSize)
            {
                return BadRequest("Yüklenen dosya boyutu 10MB'tan büyük olamaz.");
            }

            // 3. Kural: Uzantı Kontrolü (PDF, DOC, DOCX, JPG, PNG)
            var allowedExtensions = new[] { ".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png" };
            var fileExtension = Path.GetExtension(uploadDto.File.FileName).ToLower();

            if (!allowedExtensions.Contains(fileExtension))
            {
                return BadRequest($"Geçersiz dosya formatı. Sadece şu uzantılara izin verilir: {string.Join(", ", allowedExtensions)}");
            }

            try
            {
                var filePath = await _archiveService.UploadFileAsync(uploadDto);
                return Ok(new { message = "Dosya başarıyla yüklendi", path = filePath });
            }
            catch (System.Exception ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // 2. GET /api/archive (Filtreli liste: ?courseId=1&category=Final)
        [HttpGet]
        public async Task<IActionResult> GetFiles([FromQuery] int? courseId, [FromQuery] string? category)
        {
            var files = await _archiveService.GetFilteredFilesAsync(courseId, category);
            return Ok(files ?? new List<EvidenceFileDto>());
        }

        // 3. DELETE /api/archive/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            try
            {
                var result = await _archiveService.DeleteFileAsync(id);
                
                // Eğer servis false döndüyse veya bir şekilde başarısız olduysa
                if (!result) 
                {
                    return NotFound(new { message = $"ID'si {id} olan dosya bulunamadi veya zaten silinmis." });
                }
                
                return Ok(new { message = "Dosya basariyla silindi." });
            }
            catch (System.Exception ex)
            {
                // Eğer servis katmanı dosya bulamadığında hata fırlatıyorsa, onu da burada yakalayıp 404 dönüyoruz
                return NotFound(new { message = ex.Message });
            }
        }
    }
}