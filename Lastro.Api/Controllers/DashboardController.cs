using Lastro.Api.DTOs;
using Lastro.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Lastro.Api.Data;
using Lastro.Api.Models;

namespace Lastro.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/dashboard")]
public sealed class DashboardController(
    DashboardService dashboardService,
    AppDbContext dbContext,
    UsuarioAutenticado usuarioAutenticado) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<DashboardDto>> Obter(
        [FromQuery] string? periodo,
        [FromQuery] string? conta,
        [FromQuery] string intervalo = "6m",
        CancellationToken cancellationToken = default)
    {
        if (periodo is not null &&
            !DateTime.TryParseExact(periodo, "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out _) &&
            !DateTime.TryParseExact(periodo, "yyyy-MM", System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out _))
        {
            return BadRequest(new { mensagem = "O período deve estar no formato AAAA-MM ou AAAA-MM-DD." });
        }

        if (intervalo is not ("6m" or "1y" or "all"))
        {
            return BadRequest(new { mensagem = "O intervalo deve ser 6m, 1y ou all." });
        }

        var dashboard = await dashboardService.ObterAsync(
            User,
            periodo,
            intervalo,
            conta,
            cancellationToken);
        return dashboard is null ? Unauthorized() : Ok(dashboard);
    }

    [HttpPatch("metas/{id:int}/adicionar")]
    public async Task<IActionResult> AdicionarValorMeta(
        int id,
        AdicionarValorMetaDto input,
        CancellationToken cancellationToken)
    {
        if (input.Valor <= 0m)
        {
            return BadRequest(new { mensagem = "Informe um valor maior que zero." });
        }

        var pessoaId = await usuarioAutenticado.ObterPessoaIdAsync(User, cancellationToken);
        if (pessoaId is null)
        {
            return Unauthorized();
        }

        var meta = await dbContext.MetasFinanceiras
            .SingleOrDefaultAsync(
                item => item.Id == id && item.PessoaId == pessoaId.Value,
                cancellationToken);
        if (meta is null)
        {
            return NotFound(new { mensagem = "Meta não encontrada." });
        }

        meta.ValorAtual = Math.Min(meta.ValorAlvo, meta.ValorAtual + input.Valor);
        await dbContext.SaveChangesAsync(cancellationToken);
        return Ok(new MetaFinanceiraDto(meta.Id, meta.Nome, meta.ValorAtual, meta.ValorAlvo, meta.Icone));
    }
}
