namespace Lastro.Api.Models;

public class MetaFinanceira
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public decimal ValorAlvo { get; set; }
    public decimal ValorAtual { get; set; }
    public string Icone { get; set; } = string.Empty;
    public int PessoaId { get; set; }
    public Pessoa? Pessoa { get; set; }
}
