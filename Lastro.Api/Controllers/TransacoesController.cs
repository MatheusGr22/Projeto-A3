using Lastro.Api.DTOs;
using Lastro.Api.Models;
using Lastro.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Lastro.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/transacoes")]
public sealed class TransacoesController(TransacaoService transacaoService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<TransacoesPaginaDto>> Listar(
        [FromQuery] string? busca,
        [FromQuery] string? periodo,
        [FromQuery] string? categoria,
        [FromQuery] string? conta,
        [FromQuery] TipoTransacao? tipo,
        [FromQuery] int pagina = 1,
        CancellationToken cancellationToken = default)
    {
        if (pagina < 1)
        {
            return BadRequest(new { mensagem = "A página deve ser maior que zero." });
        }

        if (periodo is not null &&
            !DateTime.TryParseExact(periodo, "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out _) &&
            !DateTime.TryParseExact(periodo, "yyyy-MM", System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out _))
        {
            return BadRequest(new { mensagem = "O período deve estar no formato AAAA-MM." });
        }

        var resultado = await transacaoService.ListarAsync(
            User,
            busca,
            periodo,
            categoria,
            conta,
            tipo,
            pagina,
            cancellationToken);

        return resultado is null ? Unauthorized() : Ok(resultado);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TransacaoDto>> Obter(
        int id,
        CancellationToken cancellationToken)
    {
        var transacao = await transacaoService.ObterAsync(User, id, cancellationToken);
        return transacao is null ? NotFound() : Ok(transacao);
    }

    [HttpPost]
    public async Task<ActionResult<TransacaoDto>> Criar(
        TransacaoInputDto input,
        CancellationToken cancellationToken)
    {
        var erroValidacao = Validar(input);
        if (erroValidacao is not null)
        {
            return BadRequest(new { mensagem = erroValidacao });
        }

        var transacao = await transacaoService.CriarAsync(User, input, cancellationToken);
        if (transacao is null)
        {
            return Unauthorized();
        }

        return CreatedAtAction(nameof(Obter), new { id = transacao.Id }, transacao);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TransacaoDto>> Atualizar(
        int id,
        TransacaoInputDto input,
        CancellationToken cancellationToken)
    {
        var erroValidacao = Validar(input);
        if (erroValidacao is not null)
        {
            return BadRequest(new { mensagem = erroValidacao });
        }

        var transacao = await transacaoService.AtualizarAsync(User, id, input, cancellationToken);
        return transacao is null ? NotFound() : Ok(transacao);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id, CancellationToken cancellationToken)
    {
        var excluida = await transacaoService.ExcluirAsync(User, id, cancellationToken);
        return excluida switch
        {
            null => Unauthorized(),
            true => NoContent(),
            false => NotFound()
        };
    }

    [HttpPatch("categoria")]
    public async Task<IActionResult> AtualizarCategoria(
        EditarCategoriaInputDto input,
        CancellationToken cancellationToken)
    {
        var quantidade = await transacaoService.AtualizarCategoriaAsync(User, input, cancellationToken);
        return quantidade switch
        {
            null => Unauthorized(),
            0 => NotFound(new { mensagem = "Uma ou mais transações não foram encontradas." }),
            _ => Ok(new { quantidade })
        };
    }

    private static string? Validar(TransacaoInputDto input)
    {
        if (input.Valor < 0.01m || input.Valor > 9999999999999999m)
        {
            return "O valor deve estar entre R$ 0,01 e R$ 9.999.999.999.999.999,00.";
        }

        if (!Enum.IsDefined(input.Tipo) || !Enum.IsDefined(input.Status))
        {
            return "Tipo ou status da transação inválido.";
        }

        return input.Data == default ? "Informe a data da transação." : null;
    }
}
