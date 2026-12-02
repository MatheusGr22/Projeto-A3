using System.Globalization;
using System.Security.Claims;
using Lastro.Api.Data;
using Lastro.Api.DTOs;
using Lastro.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Lastro.Api.Services;

public sealed class DashboardService(AppDbContext dbContext, UsuarioAutenticado usuarioAutenticado)
{
    public async Task<DashboardDto?> ObterAsync(
        ClaimsPrincipal principal,
        string? periodo,
        string intervalo,
        string? conta,
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(principal, cancellationToken);
        if (pessoaId is null)
        {
            return null;
        }

        var transacoes = dbContext.Transacoes
            .AsNoTracking()
            .Where(item => item.PessoaId == pessoaId.Value);
        if (!string.IsNullOrWhiteSpace(conta))
        {
            transacoes = transacoes.Where(item => item.Conta == conta.Trim());
        }

        var periodoEfetivo = periodo;
        if (string.IsNullOrWhiteSpace(periodoEfetivo))
        {
            var dataMaisRecente = await transacoes
                .OrderByDescending(item => item.Data)
                .Select(item => (DateTime?)item.Data)
                .FirstOrDefaultAsync(cancellationToken);
            periodoEfetivo = dataMaisRecente?.ToString("yyyy-MM", CultureInfo.InvariantCulture)
                ?? DateTime.UtcNow.ToString("yyyy-MM", CultureInfo.InvariantCulture);
        }

        if (!DateTime.TryParseExact(
                periodoEfetivo,
                "yyyy-MM-dd",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var primeiroDia))
        {
            if (!DateTime.TryParseExact(
                    $"{periodoEfetivo}-01",
                    "yyyy-MM-dd",
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.None,
                    out primeiroDia))
            {
                throw new ArgumentException("O período deve estar no formato AAAA-MM ou AAAA-MM-DD.", nameof(periodo));
            }
        }
        var periodoDoDia = periodoEfetivo?.Length == 10;
        var proximoPeriodo = periodoDoDia ? primeiroDia.AddDays(1) : primeiroDia.AddMonths(1);
        var transacoesDoMes = transacoes.Where(item =>
            item.Data >= primeiroDia && item.Data < proximoPeriodo);
        var efetivadas = transacoesDoMes.Where(item => item.Status != StatusTransacao.Pendente);

        var receitasMes = await efetivadas
            .Where(item => item.Tipo == TipoTransacao.Entrada)
            .SumAsync(item => (decimal?)item.Valor, cancellationToken) ?? 0m;
        var despesasMes = await efetivadas
            .Where(item => item.Tipo == TipoTransacao.Saida)
            .SumAsync(item => (decimal?)item.Valor, cancellationToken) ?? 0m;

        var contas = await dbContext.ContasFinanceiras
            .Where(item => item.PessoaId == pessoaId.Value)
            .Where(item => string.IsNullOrWhiteSpace(conta) || item.Nome == conta.Trim())
            .Select(item => new { item.Id, item.Nome, item.SaldoBase, item.DataSaldoBase, item.Icone, item.Cor })
            .ToListAsync(cancellationToken);
        var movimentos = new List<Transacao>();
        if (contas.Count > 0)
        {
            var contasNomes = contas.Select(item => item.Nome).ToArray();
            var dataBaseMaisAntiga = contas.Min(item => item.DataSaldoBase);
            movimentos = await transacoes
                .Where(item =>
                    contasNomes.Contains(item.Conta) &&
                    item.Data >= dataBaseMaisAntiga &&
                    item.Data < proximoPeriodo &&
                    item.Status != StatusTransacao.Pendente)
                .ToListAsync(cancellationToken);
        }

        var saldoEmContas = contas
            .Where(conta => proximoPeriodo.AddDays(-1) >= conta.DataSaldoBase)
            .Sum(conta => conta.SaldoBase + movimentos
                .Where(item => item.Conta == conta.Nome && item.Data >= conta.DataSaldoBase)
                .Sum(item => item.Tipo switch
                {
                    TipoTransacao.Entrada => item.Valor,
                    TipoTransacao.Saida or TipoTransacao.Transferencia => -item.Valor,
                    _ => 0m
                }));
        var totalInvestido = await dbContext.Investimentos
            .Where(item =>
                item.PessoaId == pessoaId.Value &&
                item.DataAplicacao < proximoPeriodo)
            .SumAsync(item => (decimal?)item.ValorAplicado, cancellationToken) ?? 0m;
        var orcamento = await dbContext.OrcamentosMensais
            .Where(item => item.PessoaId == pessoaId.Value && item.Mes == primeiroDia)
            .Select(item => (decimal?)item.ValorLimite)
            .SingleOrDefaultAsync(cancellationToken);

        var categoriasDados = await efetivadas
            .Where(item => item.Tipo == TipoTransacao.Saida)
            .GroupBy(item => item.Categoria)
            .Select(grupo => new
            {
                Categoria = grupo.Key,
                Valor = grupo.Sum(item => (decimal?)item.Valor) ?? 0m
            })
            .OrderByDescending(item => item.Valor)
            .ToListAsync(cancellationToken);
        var categorias = categoriasDados
            .Select(item => new DespesaCategoriaDto(item.Categoria, item.Valor))
            .ToList();

        var ultimasTransacoes = await transacoesDoMes
            .OrderByDescending(item => item.Data)
            .ThenByDescending(item => item.Id)
            .Take(4)
            .Select(item => new TransacaoDto(
                item.Id,
                item.Descricao,
                item.Detalhe,
                item.Valor,
                item.Tipo,
                item.Categoria,
                item.Conta,
                item.Status,
                item.Data))
            .ToListAsync(cancellationToken);

        var mesesNoGrafico = intervalo switch
        {
            "6m" => 6,
            "1y" => 12,
            "all" => (int?)null,
            _ => throw new ArgumentException("Intervalo inválido.", nameof(intervalo))
        };
        var inicioGrafico = mesesNoGrafico is null
            ? (DateTime?)null
            : primeiroDia.AddMonths(1 - mesesNoGrafico.Value);
        var historicoQuery = dbContext.HistoricoPatrimonial
            .AsNoTracking()
            .Where(item => item.PessoaId == pessoaId.Value && item.DataReferencia < proximoPeriodo);
        if (inicioGrafico is not null)
        {
            historicoQuery = historicoQuery.Where(item => item.DataReferencia >= inicioGrafico.Value);
        }

        var evolucao = await historicoQuery
            .OrderBy(item => item.DataReferencia)
            .Select(item => new PontoPatrimonioDto(item.DataReferencia, item.Valor))
            .ToListAsync(cancellationToken);
        var totalInvestidoExibido = string.IsNullOrWhiteSpace(conta) ? totalInvestido : 0m;
        var patrimonioTotal = saldoEmContas + totalInvestidoExibido;
        var dataReferenciaAtual = proximoPeriodo.AddDays(-1);
        var periodoAnterior = primeiroDia.AddMonths(-1);
        var patrimonioMesAnterior = evolucao.FirstOrDefault(item =>
            item.Data.Year == periodoAnterior.Year && item.Data.Month == periodoAnterior.Month)?.Valor;
        var indicePeriodo = evolucao.FindIndex(item =>
            item.Data.Year == primeiroDia.Year && item.Data.Month == primeiroDia.Month);
        if (indicePeriodo >= 0)
        {
            evolucao[indicePeriodo] = new PontoPatrimonioDto(dataReferenciaAtual, patrimonioTotal);
        }
        else if (evolucao.Count == 0 || evolucao[^1].Data < primeiroDia)
        {
            evolucao.Add(new PontoPatrimonioDto(dataReferenciaAtual, patrimonioTotal));
        }
        decimal? variacaoPatrimonio = evolucao.Count > 1
            ? evolucao[^1].Valor - evolucao[0].Valor
            : null;
        decimal? variacaoPercentualMesAnterior = patrimonioMesAnterior is > 0m
            ? decimal.Round((patrimonioTotal - patrimonioMesAnterior.Value) / patrimonioMesAnterior.Value * 100m, 2)
            : null;

        var metas = await dbContext.MetasFinanceiras
            .AsNoTracking()
            .Where(item => item.PessoaId == pessoaId.Value)
            .OrderBy(item => item.Id)
            .Select(item => new MetaFinanceiraDto(
                item.Id,
                item.Nome,
                item.ValorAtual,
                item.ValorAlvo,
                item.Icone))
            .ToListAsync(cancellationToken);
        var valorInvestidoNoPeriodo = await transacoesDoMes
            .Where(item =>
                item.Tipo == TipoTransacao.Transferencia &&
                item.Status == StatusTransacao.Transferido &&
                item.Categoria == "Investimentos")
            .SumAsync(item => (decimal?)item.Valor, cancellationToken) ?? 0m;
        var todasContas = await dbContext.ContasFinanceiras
            .AsNoTracking()
            .Where(item => item.PessoaId == pessoaId.Value)
            .OrderBy(item => item.Id)
            .Select(item => new ContaFinanceiraDto(
                item.Id,
                item.Nome,
                item.SaldoBase,
                item.Icone,
                item.Cor,
                item.Descricao))
            .ToListAsync(cancellationToken);

        return new DashboardDto(
            periodoEfetivo ?? primeiroDia.ToString("yyyy-MM", CultureInfo.InvariantCulture),
            patrimonioTotal,
            saldoEmContas,
            contas.Count,
            totalInvestidoExibido,
            receitasMes,
            despesasMes,
            orcamento,
            orcamento is null ? null : orcamento.Value - despesasMes,
            receitasMes == 0m ? null : decimal.Round(
                (receitasMes - despesasMes) / receitasMes * 100m, 1),
            valorInvestidoNoPeriodo,
            variacaoPatrimonio,
            variacaoPercentualMesAnterior,
            evolucao,
            categorias,
            ultimasTransacoes,
            metas,
            todasContas);
    }
}
