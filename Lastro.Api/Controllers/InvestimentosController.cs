using Lastro.Api.Data;
using Lastro.Api.DTOs;
using Lastro.Api.Models;
using Lastro.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lastro.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/investimentos")]
public sealed class InvestimentosController(
    AppDbContext dbContext,
    UsuarioAutenticado usuarioAutenticado) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<InvestimentoOutputDto>> Criar(
        InvestimentoInputDto input,
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(User, cancellationToken);
        if (pessoaId is null)
        {
            return Unauthorized();
        }

        if (string.IsNullOrWhiteSpace(input.Ativo) ||
            input.ValorAplicado <= 0 ||
            input.TaxaRendimento < 0 ||
            input.DataAplicacao == default ||
            !Enum.IsDefined(input.Tipo))
        {
            return BadRequest(new { mensagem = "Informe um ativo válido, valor, taxa e data." });
        }

        var investimento = new Investimento
        {
            PessoaId = pessoaId.Value,
            Ativo = input.Ativo.Trim(),
            ValorAplicado = input.ValorAplicado,
            TaxaRendimento = input.TaxaRendimento,
            DataAplicacao = input.DataAplicacao.Date,
            Tipo = input.Tipo
        };
        dbContext.Investimentos.Add(investimento);
        await dbContext.SaveChangesAsync(cancellationToken);

        var pessoaNome = await dbContext.Pessoas
            .Where(pessoa => pessoa.Id == pessoaId.Value)
            .Select(pessoa => pessoa.Nome)
            .SingleAsync(cancellationToken);

        return Ok(new InvestimentoOutputDto
        {
            Id = investimento.Id,
            PessoaId = pessoaId.Value,
            NomeTitular = pessoaNome,
            Ativo = investimento.Ativo,
            ValorAplicado = investimento.ValorAplicado,
            TaxaRendimento = investimento.TaxaRendimento,
            DataAplicacao = investimento.DataAplicacao,
            Tipo = investimento.Tipo.ToString()
        });
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<InvestimentoOutputDto>>> Get(
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(User, cancellationToken);
        if (pessoaId is null)
        {
            return Unauthorized();
        }

        var investimentos = await dbContext.Investimentos
            .Where(investimento => investimento.PessoaId == pessoaId.Value)
            .OrderByDescending(investimento => investimento.DataAplicacao)
            .Select(investimento => new InvestimentoOutputDto
            {
                Id = investimento.Id,
                PessoaId = investimento.PessoaId,
                NomeTitular = investimento.Pessoa!.Nome,
                Ativo = investimento.Ativo,
                ValorAplicado = investimento.ValorAplicado,
                TaxaRendimento = investimento.TaxaRendimento,
                DataAplicacao = investimento.DataAplicacao,
                Tipo = investimento.Tipo.ToString()
            })
            .ToListAsync(cancellationToken);

        return Ok(investimentos);
    }
}
