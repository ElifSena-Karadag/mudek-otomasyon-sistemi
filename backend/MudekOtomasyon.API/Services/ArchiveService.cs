using Microsoft.EntityFrameworkCore;
using MudekOtomasyon.API.Data;
using MudekOtomasyon.API.DTOs;
using MudekOtomasyon.API.Models;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace MudekOtomasyon.API.Services;

public class ArchiveService : IArchiveService
{
    private readonly AppDbContext _context;

    public ArchiveService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<string> UploadFileAsync(UploadDto uploadDto)
    {
        return await Task.FromResult("DosyaYolu");
    }

    public async Task<IEnumerable<EvidenceFileDto>> GetFilteredFilesAsync(int? courseId, string? category)
{
    // 1. Veritabanı sorgusunu IQueryable (esnek sorgu) olarak başlatıyoruz
    // NOT: Eğer veritabanı tablo adın EvidenceFiles değil de Archives ise burayı ona göre düzelt kral
    var query = _context.EvidenceFiles.AsQueryable();

    // 2. KONTROL: Eğer Controller'dan courseId dolu geldiyse filtrele
    if (courseId.HasValue)
    {
        query = query.Where(f => f.CourseId == courseId.Value);
    }

    // 3. KONTROL: Eğer Controller'dan category dolu geldiyse filtrele
    if (!string.IsNullOrEmpty(category))
    {
        query = query.Where(f => f.Category == category);
    }

    // 4. Filtrelenmiş veriyi DTO'ya dönüştürüp listeliyoruz. Veri yoksa otomatik [] döner.
    return await query.Select(f => new EvidenceFileDto
    {
        Id = f.Id,
        FileName = f.FileName,
        Category = f.Category,
        CourseId = f.CourseId
    }).ToListAsync();
}

    public async Task<bool> DeleteFileAsync(int id)
    {
        return await Task.FromResult(true);
    }
}