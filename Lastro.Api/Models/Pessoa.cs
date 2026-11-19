namespace Lastro.Api.Models;

public class Pessoa
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Cpf { get; set; } = string.Empty;
    public List<Investimento> Investimentos { get; set; } = new();
    public List<Transacao> Transacoes { get; set; } = new();
    public List<ContaFinanceira> ContasFinanceiras { get; set; } = new();
    public List<MetaFinanceira> MetasFinanceiras { get; set; } = new();
    public List<PatrimonioHistorico> HistoricoPatrimonial { get; set; } = new();
    public List<OrcamentoMensal> OrcamentosMensais { get; set; } = new();
    public Usuario? Usuario { get; set; }
}