using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MudekOtomasyon.API.Migrations
{
    /// <inheritdoc />
    public partial class AddDegerlendirmelerJsonToCourse : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DegerlendirmelerJson",
                table: "Courses",
                type: "json",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DegerlendirmelerJson",
                table: "Courses");
        }
    }
}
