using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814

namespace MudekOtomasyon.API.Migrations
{
    /// <inheritdoc />
    public partial class AddRemainingProgramOutcomes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // INSERT IGNORE: kaydı zaten olan veritabanlarında hata vermez; tüm 11 PÇ eklenir
            migrationBuilder.Sql(@"
                INSERT IGNORE INTO `ProgramOutcomes` (`Id`, `Code`, `Description`) VALUES
                (1,  'PÇ1',  'Matematik, fen bilimleri ve mühendislik bilgisini uygulama becerisi'),
                (2,  'PÇ2',  'Deney tasarlama, analiz etme becerisi'),
                (3,  'PÇ3',  'Karmaşık mühendislik problemlerini çözme becerisi'),
                (4,  'PÇ4',  'Modern teknik ve araçları kullanma becerisi'),
                (5,  'PÇ5',  'Disiplinler arası takım çalışması becerisi'),
                (6,  'PÇ6',  'Mesleki ve etik sorumluluk bilinci'),
                (7,  'PÇ7',  'Etkin iletişim kurma becerisi'),
                (8,  'PÇ8',  'Yaşam boyu öğrenme bilinci'),
                (9,  'PÇ9',  'Mühendislik uygulamalarının toplumsal etkileri hakkında farkındalık'),
                (10, 'PÇ10', 'Proje yönetimi ve risk yönetimi bilgisi'),
                (11, 'PÇ11', 'Çağın mühendislik sorunları hakkında farkındalık');
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM `ProgramOutcomes` WHERE `Id` IN (1,2,3,4,5,6,7,8,9,10,11);");
        }
    }
}
