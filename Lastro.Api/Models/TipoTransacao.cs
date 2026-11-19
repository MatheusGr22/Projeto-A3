namespace Lastro.Api.Models;

public enum TipoTransacao
{
    Entrada,
    Saida,
    Transferencia
}

public enum StatusTransacao
{
    Pago,
    Recebido,
    Transferido,
    Pendente
}
