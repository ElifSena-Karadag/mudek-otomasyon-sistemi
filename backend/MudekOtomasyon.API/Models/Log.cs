namespace MudekOtomasyon.API.Models;

public class Log
{
    public int Id { get; set; }
    public string Scope { get; set; } = "";
    public string Islem { get; set; } = "";
    public string IslemTuru { get; set; } = "";
    public string YapanKisi { get; set; } = "";
    public string Rol { get; set; } = "";
    public string Bolum { get; set; } = "";
    public string DersKodu { get; set; } = "";
    public string DersAdi { get; set; } = "";
    public string TarihSaat { get; set; } = "";
}
