namespace Lastro.Api.Models;

public class Transacao
{
    public int Id { get; set; }
    public string Descricao { get; set; } = string.Empty;
    public string? Detalhe { get; set; }
    public decimal Valor { get; set; }
    public TipoTransacao Tipo { get; set; }
    public string Categoria { get; set; } = string.Empty;
    public string Conta { get; set; } = string.Empty;
    public StatusTransacao Status { get; set; }
    public DateTime Data { get; set; }
    public int PessoaId { get; set; }
    public Pessoa? Pessoa { get; set; }
}
