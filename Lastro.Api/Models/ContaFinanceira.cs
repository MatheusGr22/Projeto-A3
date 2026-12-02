namespace Lastro.Api.Models;

public class ContaFinanceira
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public decimal SaldoBase { get; set; }
    public DateTime DataSaldoBase { get; set; }
    public string Descricao { get; set; } = string.Empty;
    public string Icone { get; set; } = "wallet";
    public string Cor { get; set; } = "#14835e";
    public int PessoaId { get; set; }
    public Pessoa? Pessoa { get; set; }
}
