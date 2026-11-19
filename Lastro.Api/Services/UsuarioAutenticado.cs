using System.Security.Claims;
using Lastro.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Lastro.Api.Services;

public sealed class UsuarioAutenticado(AppDbContext dbContext)
{
    public async Task<int?> ObterPessoaIdAsync(
        ClaimsPrincipal principal,
        CancellationToken cancellationToken)
    {
        var id = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(id, out var usuarioId))
        {
            return null;
        }

        return await dbContext.Usuarios
            .Where(usuario => usuario.Id == usuarioId)
            .Select(usuario => (int?)usuario.PessoaId)
            .SingleOrDefaultAsync(cancellationToken);
    }
}
