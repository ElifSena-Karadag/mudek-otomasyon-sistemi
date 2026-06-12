using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MudekOtomasyon.API.Migrations
{
    /// <inheritdoc />
    public partial class AddBolumDurumToUser : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Bolum",
                table: "Users",
                type: "longtext",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Durum",
                table: "Users",
                type: "longtext",
                nullable: false,
                defaultValue: "Aktif");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "Bolum", table: "Users");
            migrationBuilder.DropColumn(name: "Durum", table: "Users");
        }
    }
}
