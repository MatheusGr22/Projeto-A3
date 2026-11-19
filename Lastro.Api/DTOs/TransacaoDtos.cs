using System.ComponentModel.DataAnnotations;
using Lastro.Api.Models;

namespace Lastro.Api.DTOs;

public sealed class TransacaoInputDto
{
    [Required]
    [StringLength(120, MinimumLength = 2)]
    public string Descricao { get; init; } = string.Empty;

    [StringLength(180)]
    public string? Detalhe { get; init; }

    public decimal Valor { get; init; }

    public TipoTransacao Tipo { get; init; }

    [Required]
    [StringLength(60, MinimumLength = 2)]
    public string Categoria { get; init; } = string.Empty;

    [Required]
    [StringLength(60, MinimumLength = 2)]
    public string Conta { get; init; } = string.Empty;

    public StatusTransacao Status { get; init; }

    public DateTime Data { get; init; }
}

public sealed class EditarCategoriaInputDto
{
    [Required]
    [MinLength(1)]
    [MaxLength(100)]
    public IReadOnlyList<int> Ids { get; init; } = [];

    [Required]
    [StringLength(60, MinimumLength = 2)]
    public string Categoria { get; init; } = string.Empty;
}

public sealed record TransacaoDto(
    int Id,
    string Descricao,
    string? Detalhe,
    decimal Valor,
    TipoTransacao Tipo,
    string Categoria,
    string Conta,
    StatusTransacao Status,
    DateTime Data);

public sealed record ResumoTransacoesDto(
    decimal TotalEntradas,
    decimal TotalSaidas,
    decimal Resultado,
    int QuantidadeEntradas,
    int QuantidadeSaidas,
    int QuantidadeTransferencias);

public sealed record TransacoesPaginaDto(
    IReadOnlyList<TransacaoDto> Itens,
    ResumoTransacoesDto Resumo,
    IReadOnlyList<string> Categorias,
    IReadOnlyList<string> Contas,
    int Pagina,
    int TamanhoPagina,
    int TotalItens,
    int TotalPaginas,
    string Periodo);
