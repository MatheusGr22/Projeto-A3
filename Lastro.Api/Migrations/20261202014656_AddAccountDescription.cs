using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lastro.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddAccountDescription : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Descricao",
                table: "ContasFinanceiras",
                type: "TEXT",
                maxLength: 180,
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Descricao",
                table: "ContasFinanceiras");
        }
    }
}
