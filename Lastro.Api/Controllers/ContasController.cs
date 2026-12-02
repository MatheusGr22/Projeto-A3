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
[Route("api/contas")]
public sealed class ContasController(
    AppDbContext dbContext,
    UsuarioAutenticado usuarioAutenticado) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ContaFinanceiraDto>>> Listar(
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(User, cancellationToken);
        if (pessoaId is null) return Unauthorized();

        var contas = await dbContext.ContasFinanceiras
            .AsNoTracking()
            .Where(conta => conta.PessoaId == pessoaId.Value)
            .OrderBy(conta => conta.Id)
            .Select(conta => new ContaFinanceiraDto(
                conta.Id,
                conta.Nome,
                conta.SaldoBase,
                conta.Icone,
                conta.Cor,
                conta.Descricao))
            .ToListAsync(cancellationToken);

        return Ok(contas);
    }

    [HttpPost]
    public async Task<ActionResult<ContaFinanceiraDto>> Criar(
        ContaFinanceiraInputDto input,
        CancellationToken cancellationToken)
    {
        var nome = input.Nome.Trim();
        if (nome.Length < 2)
            return BadRequest(new { mensagem = "Informe um apelido válido para a conta." });
        if (input.SaldoInicial < 0)
            return BadRequest(new { mensagem = "O saldo inicial não pode ser negativo." });

        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(User, cancellationToken);
        if (pessoaId is null) return Unauthorized();

        var existe = await dbContext.ContasFinanceiras
            .AnyAsync(conta => conta.PessoaId == pessoaId.Value && conta.Nome == nome, cancellationToken);
        if (existe)
            return Conflict(new { mensagem = "Já existe uma conta com este nome." });

        var conta = new ContaFinanceira
        {
            Nome = nome,
            SaldoBase = input.SaldoInicial,
            DataSaldoBase = DateTime.UtcNow.Date,
            Icone = string.IsNullOrWhiteSpace(input.Icone) ? "wallet" : input.Icone.Trim(),
            Cor = string.IsNullOrWhiteSpace(input.Cor) ? "#14835e" : input.Cor.Trim(),
            Descricao = input.Descricao.Trim(),
            PessoaId = pessoaId.Value
        };
        dbContext.ContasFinanceiras.Add(conta);
        await dbContext.SaveChangesAsync(cancellationToken);

        return Ok(new ContaFinanceiraDto(conta.Id, conta.Nome, conta.SaldoBase, conta.Icone, conta.Cor, conta.Descricao));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ContaFinanceiraDto>> Atualizar(
        int id,
        ContaFinanceiraInputDto input,
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(User, cancellationToken);
        if (pessoaId is null) return Unauthorized();

        var conta = await dbContext.ContasFinanceiras
            .SingleOrDefaultAsync(item => item.Id == id && item.PessoaId == pessoaId.Value, cancellationToken);
        if (conta is null) return NotFound();

        var nome = input.Nome.Trim();
        if (nome.Length < 2)
            return BadRequest(new { mensagem = "Informe um apelido válido para a conta." });

        var existe = await dbContext.ContasFinanceiras
            .AnyAsync(item => item.Id != id && item.PessoaId == pessoaId.Value && item.Nome == nome, cancellationToken);
        if (existe)
            return Conflict(new { mensagem = "Já existe uma conta com este nome." });

        conta.Nome = nome;
        conta.SaldoBase = input.SaldoInicial;
        conta.Icone = string.IsNullOrWhiteSpace(input.Icone) ? "wallet" : input.Icone.Trim();
        conta.Cor = string.IsNullOrWhiteSpace(input.Cor) ? "#14835e" : input.Cor.Trim();
        conta.Descricao = input.Descricao.Trim();
        await dbContext.SaveChangesAsync(cancellationToken);

        return Ok(new ContaFinanceiraDto(conta.Id, conta.Nome, conta.SaldoBase, conta.Icone, conta.Cor, conta.Descricao));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(
        int id,
        CancellationToken cancellationToken)
    {
        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(User, cancellationToken);
        if (pessoaId is null) return Unauthorized();

        var conta = await dbContext.ContasFinanceiras
            .SingleOrDefaultAsync(item => item.Id == id && item.PessoaId == pessoaId.Value, cancellationToken);
        if (conta is null) return NotFound();

        dbContext.ContasFinanceiras.Remove(conta);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
