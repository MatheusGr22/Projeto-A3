namespace Lastro.Api.DTOs;

public sealed record PontoPatrimonioDto(DateTime Data, decimal Valor);

public sealed record DespesaCategoriaDto(string Categoria, decimal Valor);

public sealed record MetaFinanceiraDto(
    int Id,
    string Nome,
    decimal ValorAtual,
    decimal ValorAlvo,
    string Icone);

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
    IReadOnlyList<MetaFinanceiraDto> Metas);
