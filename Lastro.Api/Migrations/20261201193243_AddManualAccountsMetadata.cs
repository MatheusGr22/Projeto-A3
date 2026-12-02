using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lastro.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddManualAccountsMetadata : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Cor",
                table: "ContasFinanceiras",
                type: "TEXT",
                maxLength: 20,
                nullable: false,
                defaultValue: "#14835e");

            migrationBuilder.AddColumn<string>(
                name: "Icone",
                table: "ContasFinanceiras",
                type: "TEXT",
                maxLength: 30,
                nullable: false,
                defaultValue: "wallet");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Cor",
                table: "ContasFinanceiras");

            migrationBuilder.DropColumn(
                name: "Icone",
                table: "ContasFinanceiras");
        }
    }
}
