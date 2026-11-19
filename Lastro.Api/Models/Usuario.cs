namespace Lastro.Api.Models;

public class Usuario
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string SenhaHash { get; set; } = string.Empty;
    public bool EhDemonstracao { get; set; }
    public bool DadosDemonstracaoSemeados { get; set; }
    public bool PainelDemonstracaoSemeado { get; set; }
    public int PessoaId { get; set; }
    public Pessoa Pessoa { get; set; } = null!;
}
