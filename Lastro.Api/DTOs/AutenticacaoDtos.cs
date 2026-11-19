using System.ComponentModel.DataAnnotations;

namespace Lastro.Api.DTOs;

public sealed class LoginInputDto
{
    [Required]
    [EmailAddress]
    [StringLength(254)]
    public string Email { get; init; } = string.Empty;

    [Required]
    [MinLength(1)]
    [StringLength(200)]
    public string Senha { get; init; } = string.Empty;

    public bool LembrarDeMim { get; init; }
}

public sealed record UsuarioAutenticadoDto(string Nome, string Email, bool EhDemonstracao);
