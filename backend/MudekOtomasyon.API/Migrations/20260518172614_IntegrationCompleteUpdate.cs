using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MudekOtomasyon.API.Migrations
{
    /// <inheritdoc />
    public partial class IntegrationCompleteUpdate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_CourseEvidence_Courses_CourseId",
                table: "CourseEvidence");

            migrationBuilder.DropForeignKey(
                name: "FK_CourseEvidence_Users_UploadedBy",
                table: "CourseEvidence");

            migrationBuilder.DropPrimaryKey(
                name: "PK_CourseEvidence",
                table: "CourseEvidence");

            migrationBuilder.RenameTable(
                name: "CourseEvidence",
                newName: "CourseEvidences");

            migrationBuilder.RenameIndex(
                name: "IX_CourseEvidence_UploadedBy",
                table: "CourseEvidences",
                newName: "IX_CourseEvidences_UploadedBy");

            migrationBuilder.RenameIndex(
                name: "IX_CourseEvidence_CourseId",
                table: "CourseEvidences",
                newName: "IX_CourseEvidences_CourseId");

            migrationBuilder.AlterColumn<string>(
                name: "Email",
                table: "Users",
                type: "varchar(255)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "longtext")
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddPrimaryKey(
                name: "PK_CourseEvidences",
                table: "CourseEvidences",
                column: "Id");

            migrationBuilder.CreateIndex(
                name: "IX_Users_Email",
                table: "Users",
                column: "Email",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_CourseEvidences_Courses_CourseId",
                table: "CourseEvidences",
                column: "CourseId",
                principalTable: "Courses",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_CourseEvidences_Users_UploadedBy",
                table: "CourseEvidences",
                column: "UploadedBy",
                principalTable: "Users",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_CourseEvidences_Courses_CourseId",
                table: "CourseEvidences");

            migrationBuilder.DropForeignKey(
                name: "FK_CourseEvidences_Users_UploadedBy",
                table: "CourseEvidences");

            migrationBuilder.DropIndex(
                name: "IX_Users_Email",
                table: "Users");

            migrationBuilder.DropPrimaryKey(
                name: "PK_CourseEvidences",
                table: "CourseEvidences");

            migrationBuilder.RenameTable(
                name: "CourseEvidences",
                newName: "CourseEvidence");

            migrationBuilder.RenameIndex(
                name: "IX_CourseEvidences_UploadedBy",
                table: "CourseEvidence",
                newName: "IX_CourseEvidence_UploadedBy");

            migrationBuilder.RenameIndex(
                name: "IX_CourseEvidences_CourseId",
                table: "CourseEvidence",
                newName: "IX_CourseEvidence_CourseId");

            migrationBuilder.AlterColumn<string>(
                name: "Email",
                table: "Users",
                type: "longtext",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "varchar(255)")
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddPrimaryKey(
                name: "PK_CourseEvidence",
                table: "CourseEvidence",
                column: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_CourseEvidence_Courses_CourseId",
                table: "CourseEvidence",
                column: "CourseId",
                principalTable: "Courses",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_CourseEvidence_Users_UploadedBy",
                table: "CourseEvidence",
                column: "UploadedBy",
                principalTable: "Users",
                principalColumn: "Id");
        }
    }
}
