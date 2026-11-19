namespace Lastro.Api.Models;

public class PatrimonioHistorico
{
    public int Id { get; set; }
    public DateTime DataReferencia { get; set; }
    public decimal Valor { get; set; }
    public int PessoaId { get; set; }
    public Pessoa? Pessoa { get; set; }
}
