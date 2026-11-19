using Lastro.Api.DTOs;
using Lastro.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Lastro.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/dashboard")]
public sealed class DashboardController(DashboardService dashboardService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<DashboardDto>> Obter(
        [FromQuery] string? periodo,
        [FromQuery] string intervalo = "6m",
        CancellationToken cancellationToken = default)
    {
        if (periodo is not null &&
            !DateTime.TryParseExact(
                $"{periodo}-01",
                "yyyy-MM-dd",
                System.Globalization.CultureInfo.InvariantCulture,
                System.Globalization.DateTimeStyles.None,
                out _))
        {
            return BadRequest(new { mensagem = "O período deve estar no formato AAAA-MM." });
        }

        if (intervalo is not ("6m" or "1y" or "all"))
        {
            return BadRequest(new { mensagem = "O intervalo deve ser 6m, 1y ou all." });
        }

        var dashboard = await dashboardService.ObterAsync(
            User,
            periodo,
            intervalo,
            cancellationToken);
        return dashboard is null ? Unauthorized() : Ok(dashboard);
    }
}
