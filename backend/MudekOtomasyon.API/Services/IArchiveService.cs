using MudekOtomasyon.API.DTOs;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace MudekOtomasyon.API.Services;

public interface IArchiveService
{
    Task<string> UploadFileAsync(UploadDto uploadDto);
    Task<IEnumerable<EvidenceFileDto>> GetFilteredFilesAsync(int? courseId , string? category);
    Task<bool> DeleteFileAsync(int id);
}