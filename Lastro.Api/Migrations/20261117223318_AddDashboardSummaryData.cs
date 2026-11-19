using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lastro.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddDashboardSummaryData : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "PainelDemonstracaoSemeado",
                table: "Usuarios",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "ContasFinanceiras",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Nome = table.Column<string>(type: "TEXT", maxLength: 60, nullable: false),
                    SaldoBase = table.Column<decimal>(type: "TEXT", precision: 18, scale: 2, nullable: false),
                    DataSaldoBase = table.Column<DateTime>(type: "TEXT", nullable: false),
                    PessoaId = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContasFinanceiras", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ContasFinanceiras_Pessoas_PessoaId",
                        column: x => x.PessoaId,
                        principalTable: "Pessoas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "HistoricoPatrimonial",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    DataReferencia = table.Column<DateTime>(type: "TEXT", nullable: false),
                    Valor = table.Column<decimal>(type: "TEXT", precision: 18, scale: 2, nullable: false),
                    PessoaId = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HistoricoPatrimonial", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HistoricoPatrimonial_Pessoas_PessoaId",
                        column: x => x.PessoaId,
                        principalTable: "Pessoas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "MetasFinanceiras",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Nome = table.Column<string>(type: "TEXT", maxLength: 80, nullable: false),
                    ValorAlvo = table.Column<decimal>(type: "TEXT", precision: 18, scale: 2, nullable: false),
                    ValorAtual = table.Column<decimal>(type: "TEXT", precision: 18, scale: 2, nullable: false),
                    Icone = table.Column<string>(type: "TEXT", maxLength: 30, nullable: false),
                    PessoaId = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MetasFinanceiras", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MetasFinanceiras_Pessoas_PessoaId",
                        column: x => x.PessoaId,
                        principalTable: "Pessoas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "OrcamentosMensais",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Mes = table.Column<DateTime>(type: "TEXT", nullable: false),
                    ValorLimite = table.Column<decimal>(type: "TEXT", precision: 18, scale: 2, nullable: false),
                    PessoaId = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrcamentosMensais", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OrcamentosMensais_Pessoas_PessoaId",
                        column: x => x.PessoaId,
                        principalTable: "Pessoas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ContasFinanceiras_PessoaId_Nome",
                table: "ContasFinanceiras",
                columns: new[] { "PessoaId", "Nome" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HistoricoPatrimonial_PessoaId_DataReferencia",
                table: "HistoricoPatrimonial",
                columns: new[] { "PessoaId", "DataReferencia" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MetasFinanceiras_PessoaId",
                table: "MetasFinanceiras",
                column: "PessoaId");

            migrationBuilder.CreateIndex(
                name: "IX_OrcamentosMensais_PessoaId_Mes",
                table: "OrcamentosMensais",
                columns: new[] { "PessoaId", "Mes" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ContasFinanceiras");

            migrationBuilder.DropTable(
                name: "HistoricoPatrimonial");

            migrationBuilder.DropTable(
                name: "MetasFinanceiras");

            migrationBuilder.DropTable(
                name: "OrcamentosMensais");

            migrationBuilder.DropColumn(
                name: "PainelDemonstracaoSemeado",
                table: "Usuarios");
        }
    }
}
