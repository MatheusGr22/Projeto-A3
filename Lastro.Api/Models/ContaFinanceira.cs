namespace Lastro.Api.Models;

public class ContaFinanceira
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public decimal SaldoBase { get; set; }
    public DateTime DataSaldoBase { get; set; }
    public int PessoaId { get; set; }
    public Pessoa? Pessoa { get; set; }
}
