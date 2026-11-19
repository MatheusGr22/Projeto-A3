using System.Security.Claims;
using Lastro.Api.Data;
using Lastro.Api.DTOs;
using Lastro.Api.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lastro.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AutenticacaoController(
    AppDbContext dbContext,
    IPasswordHasher<Usuario> passwordHasher,
    IWebHostEnvironment environment) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<UsuarioAutenticadoDto>> Login(
        LoginInputDto input,
        CancellationToken cancellationToken)
    {
        var email = input.Email.Trim().ToLowerInvariant();
        var usuario = await dbContext.Usuarios
            .Include(conta => conta.Pessoa)
            .SingleOrDefaultAsync(conta => conta.Email == email, cancellationToken);

        if (usuario is null ||
            (usuario.EhDemonstracao && environment.IsProduction()) ||
            passwordHasher.VerifyHashedPassword(usuario, usuario.SenhaHash, input.Senha)
                == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new { mensagem = "E-mail ou senha inválidos." });
        }

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, usuario.Id.ToString()),
            new Claim(ClaimTypes.Name, usuario.Pessoa.Nome),
            new Claim(ClaimTypes.Email, usuario.Email)
        };
        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        var properties = new AuthenticationProperties { IsPersistent = input.LembrarDeMim };
        if (input.LembrarDeMim)
        {
            properties.ExpiresUtc = DateTimeOffset.UtcNow.AddDays(14);
        }

        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity),
            properties);

        return Ok(ToDto(usuario));
    }

    [AllowAnonymous]
    [HttpGet("me")]
    public async Task<ActionResult<UsuarioAutenticadoDto?>> Me(CancellationToken cancellationToken)
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(id, out var usuarioId))
        {
            return Ok((UsuarioAutenticadoDto?)null);
        }

        var usuario = await dbContext.Usuarios
            .Include(conta => conta.Pessoa)
            .SingleOrDefaultAsync(conta => conta.Id == usuarioId, cancellationToken);

        if (usuario is null || (usuario.EhDemonstracao && environment.IsProduction()))
        {
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Ok((UsuarioAutenticadoDto?)null);
        }

        return Ok(ToDto(usuario));
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return NoContent();
    }

    private static UsuarioAutenticadoDto ToDto(Usuario usuario) =>
        new(usuario.Pessoa.Nome, usuario.Email, usuario.EhDemonstracao);
}
