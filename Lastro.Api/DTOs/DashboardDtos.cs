namespace Lastro.Api.DTOs;

public sealed record PontoPatrimonioDto(DateTime Data, decimal Valor);

public sealed record DespesaCategoriaDto(string Categoria, decimal Valor);

public sealed record MetaFinanceiraDto(
    int Id,
    string Nome,
    decimal ValorAtual,
    decimal ValorAlvo,
    string Icone);

public sealed record AdicionarValorMetaDto(decimal Valor);

public sealed record ContaFinanceiraDto(
    int Id,
    string Nome,
    decimal SaldoBase,
    string Icone,
    string Cor,
    string Descricao);

public sealed class ContaFinanceiraInputDto
{
    [System.ComponentModel.DataAnnotations.Required]
    [System.ComponentModel.DataAnnotations.StringLength(60, MinimumLength = 2)]
    public string Nome { get; init; } = string.Empty;
    public decimal SaldoInicial { get; init; }
    [System.ComponentModel.DataAnnotations.StringLength(30)]
    public string Icone { get; init; } = "wallet";
    [System.ComponentModel.DataAnnotations.StringLength(20)]
    public string Cor { get; init; } = "#14835e";
    [System.ComponentModel.DataAnnotations.StringLength(180)]
    public string Descricao { get; init; } = string.Empty;
}

public sealed record DashboardDto(
    string Periodo,
    decimal PatrimonioTotal,
    decimal SaldoEmContas,
    int QuantidadeContas,
    decimal TotalInvestido,
    decimal ReceitasMes,
    decimal DespesasMes,
    decimal? OrcamentoMensal,
    decimal? VariacaoOrcamento,
    decimal? PercentualPoupado,
    decimal ValorInvestidoNoPeriodo,
    decimal? VariacaoPatrimonio,
    decimal? VariacaoPercentualMesAnterior,
    IReadOnlyList<PontoPatrimonioDto> EvolucaoPatrimonio,
    IReadOnlyList<DespesaCategoriaDto> DespesasPorCategoria,
    IReadOnlyList<TransacaoDto> UltimasTransacoes,
    IReadOnlyList<MetaFinanceiraDto> Metas,
    IReadOnlyList<ContaFinanceiraDto> Contas);
