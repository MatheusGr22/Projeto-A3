namespace Lastro.Api.Models;

public class OrcamentoMensal
{
    public int Id { get; set; }
    public DateTime Mes { get; set; }
    public decimal ValorLimite { get; set; }
    public int PessoaId { get; set; }
    public Pessoa? Pessoa { get; set; }
}
