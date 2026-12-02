using Lastro.Api.Data;
using Lastro.Api.DTOs;
using Lastro.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Lastro.Api.Services;

public sealed class TransacaoService(AppDbContext dbContext, UsuarioAutenticado usuarioAutenticado)
{
    public async Task<TransacoesPaginaDto?> ListarAsync(
        System.Security.Claims.ClaimsPrincipal principal,
        string? busca,
        string? periodo,
        string? categoria,
        string? conta,
        TipoTransacao? tipo,
        int pagina,
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(principal, cancellationToken);
        if (pessoaId is null)
        {
            return null;
        }

        var query = dbContext.Transacoes
            .AsNoTracking()
            .Where(transacao => transacao.PessoaId == pessoaId.Value);

        var periodoEfetivo = periodo;
        if (string.IsNullOrWhiteSpace(periodoEfetivo))
        {
            var dataMaisRecente = await query
                .OrderByDescending(transacao => transacao.Data)
                .Select(transacao => (DateTime?)transacao.Data)
                .FirstOrDefaultAsync(cancellationToken);
            periodoEfetivo = dataMaisRecente?.ToString("yyyy-MM")
                ?? DateTime.UtcNow.ToString("yyyy-MM");
        }

        if (!DateTime.TryParseExact(
                periodoEfetivo,
                "yyyy-MM-dd",
                System.Globalization.CultureInfo.InvariantCulture,
                System.Globalization.DateTimeStyles.None,
                out var primeiroDia))
        {
            if (!DateTime.TryParseExact(
                    $"{periodoEfetivo}-01",
                    "yyyy-MM-dd",
                    System.Globalization.CultureInfo.InvariantCulture,
                    System.Globalization.DateTimeStyles.None,
                    out primeiroDia))
            {
                throw new ArgumentException("O período deve estar no formato AAAA-MM ou AAAA-MM-DD.", nameof(periodo));
            }
        }

        var periodoDoDia = periodoEfetivo?.Length == 10;
        if (periodoDoDia)
        {
            periodoEfetivo = primeiroDia.ToString("yyyy-MM-dd");
        }
        var proximoPeriodo = periodoDoDia ? primeiroDia.AddDays(1) : primeiroDia.AddMonths(1);
        var periodoQuery = query.Where(transacao =>
            transacao.Data >= primeiroDia && transacao.Data < proximoPeriodo);

        var resumoDados = await periodoQuery
            .GroupBy(_ => 1)
            .Select(grupo => new
            {
                Entradas = grupo.Where(transacao =>
                        transacao.Tipo == TipoTransacao.Entrada &&
                        transacao.Status != StatusTransacao.Pendente)
                    .Sum(transacao => (decimal?)transacao.Valor) ?? 0m,
                Saidas = grupo.Where(transacao =>
                        transacao.Tipo == TipoTransacao.Saida &&
                        transacao.Status != StatusTransacao.Pendente)
                    .Sum(transacao => (decimal?)transacao.Valor) ?? 0m,
                QuantidadeEntradas = grupo.Count(transacao => transacao.Tipo == TipoTransacao.Entrada),
                QuantidadeSaidas = grupo.Count(transacao => transacao.Tipo == TipoTransacao.Saida),
                QuantidadeTransferencias = grupo.Count(transacao => transacao.Tipo == TipoTransacao.Transferencia)
            })
            .SingleOrDefaultAsync(cancellationToken);

        var categorias = await periodoQuery
            .Select(transacao => transacao.Categoria)
            .Distinct()
            .OrderBy(valor => valor)
            .ToListAsync(cancellationToken);
        var contas = await periodoQuery
            .Select(transacao => transacao.Conta)
            .Distinct()
            .OrderBy(valor => valor)
            .ToListAsync(cancellationToken);

        if (!string.IsNullOrWhiteSpace(busca))
        {
            var termo = busca.Trim();
            periodoQuery = periodoQuery.Where(transacao =>
                transacao.Descricao.Contains(termo) ||
                (transacao.Detalhe != null && transacao.Detalhe.Contains(termo)) ||
                transacao.Valor.ToString().Contains(termo));
        }

        if (!string.IsNullOrWhiteSpace(categoria))
        {
            periodoQuery = periodoQuery.Where(transacao => transacao.Categoria == categoria);
        }

        if (!string.IsNullOrWhiteSpace(conta))
        {
            periodoQuery = periodoQuery.Where(transacao => transacao.Conta == conta);
        }

        if (tipo is not null)
        {
            periodoQuery = periodoQuery.Where(transacao => transacao.Tipo == tipo);
        }

        const int tamanhoPagina = 10;
        var totalItens = await periodoQuery.CountAsync(cancellationToken);
        var totalPaginas = Math.Max(1, (int)Math.Ceiling(totalItens / (double)tamanhoPagina));
        var paginaAtual = Math.Clamp(pagina, 1, totalPaginas);
        var itens = await periodoQuery
            .OrderByDescending(transacao => transacao.Data)
            .ThenByDescending(transacao => transacao.Id)
            .Skip((paginaAtual - 1) * tamanhoPagina)
            .Take(tamanhoPagina)
            .Select(transacao => ToDto(transacao))
            .ToListAsync(cancellationToken);

        var resumo = resumoDados is null
            ? new ResumoTransacoesDto(0m, 0m, 0m, 0, 0, 0)
            : new ResumoTransacoesDto(
                resumoDados.Entradas,
                resumoDados.Saidas,
                resumoDados.Entradas - resumoDados.Saidas,
                resumoDados.QuantidadeEntradas,
                resumoDados.QuantidadeSaidas,
                resumoDados.QuantidadeTransferencias);

        return new TransacoesPaginaDto(
            itens,
            resumo,
            categorias,
            contas,
            paginaAtual,
            tamanhoPagina,
            totalItens,
            totalPaginas,
            periodoEfetivo);
    }

    public async Task<TransacaoDto?> ObterAsync(
        System.Security.Claims.ClaimsPrincipal principal,
        int id,
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(principal, cancellationToken);
        if (pessoaId is null)
        {
            return null;
        }

        var transacao = await dbContext.Transacoes
            .AsNoTracking()
            .SingleOrDefaultAsync(
                item => item.Id == id && item.PessoaId == pessoaId.Value,
                cancellationToken);

        return transacao is null ? null : ToDto(transacao);
    }

    public async Task<TransacaoDto?> CriarAsync(
        System.Security.Claims.ClaimsPrincipal principal,
        TransacaoInputDto input,
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(principal, cancellationToken);
        if (pessoaId is null)
        {
            return null;
        }

        var transacao = new Transacao { PessoaId = pessoaId.Value };
        Atualizar(transacao, input);
        await GarantirContaAsync(pessoaId.Value, transacao.Conta, transacao.Data, cancellationToken);
        dbContext.Transacoes.Add(transacao);
        await dbContext.SaveChangesAsync(cancellationToken);
        return ToDto(transacao);
    }

    public async Task<TransacaoDto?> AtualizarAsync(
        System.Security.Claims.ClaimsPrincipal principal,
        int id,
        TransacaoInputDto input,
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(principal, cancellationToken);
        if (pessoaId is null)
        {
            return null;
        }

        var transacao = await dbContext.Transacoes.SingleOrDefaultAsync(
            item => item.Id == id && item.PessoaId == pessoaId.Value,
            cancellationToken);
        if (transacao is null)
        {
            return null;
        }

        Atualizar(transacao, input);
        await GarantirContaAsync(pessoaId.Value, transacao.Conta, transacao.Data, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
        return ToDto(transacao);
    }

    public async Task<bool?> ExcluirAsync(
        System.Security.Claims.ClaimsPrincipal principal,
        int id,
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(principal, cancellationToken);
        if (pessoaId is null)
        {
            return null;
        }

        var transacao = await dbContext.Transacoes.SingleOrDefaultAsync(
            item => item.Id == id && item.PessoaId == pessoaId.Value,
            cancellationToken);
        if (transacao is null)
        {
            return false;
        }

        dbContext.Transacoes.Remove(transacao);
        await dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<int?> AtualizarCategoriaAsync(
        System.Security.Claims.ClaimsPrincipal principal,
        EditarCategoriaInputDto input,
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(principal, cancellationToken);
        if (pessoaId is null)
        {
            return null;
        }

        var ids = input.Ids.Distinct().ToArray();
        var itens = await dbContext.Transacoes
            .Where(transacao => transacao.PessoaId == pessoaId.Value && ids.Contains(transacao.Id))
            .ToListAsync(cancellationToken);
        if (itens.Count != ids.Length)
        {
            return 0;
        }

        foreach (var item in itens)
        {
            item.Categoria = input.Categoria.Trim();
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return itens.Count;
    }

    private static void Atualizar(Transacao transacao, TransacaoInputDto input)
    {
        transacao.Descricao = input.Descricao.Trim();
        transacao.Detalhe = string.IsNullOrWhiteSpace(input.Detalhe) ? null : input.Detalhe.Trim();
        transacao.Valor = input.Valor;
        transacao.Tipo = input.Tipo;
        transacao.Categoria = input.Categoria.Trim();
        transacao.Conta = input.Conta.Trim();
        transacao.Status = input.Status;
        transacao.Data = input.Data.Date;
    }

    private async Task GarantirContaAsync(
        int pessoaId,
        string nomeConta,
        DateTime data,
        CancellationToken cancellationToken)
    {
        var nomeNormalizado = nomeConta.Trim();
        var existe = await dbContext.ContasFinanceiras.AnyAsync(
            conta => conta.PessoaId == pessoaId && conta.Nome == nomeNormalizado,
            cancellationToken);
        if (existe)
        {
            return;
        }

        dbContext.ContasFinanceiras.Add(new ContaFinanceira
        {
            Nome = nomeNormalizado,
            SaldoBase = 0m,
            DataSaldoBase = data,
            PessoaId = pessoaId
        });
    }

    private static TransacaoDto ToDto(Transacao transacao) =>
        new(
            transacao.Id,
            transacao.Descricao,
            transacao.Detalhe,
            transacao.Valor,
            transacao.Tipo,
            transacao.Categoria,
            transacao.Conta,
            transacao.Status,
            transacao.Data);
}
