using Lastro.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Lastro.Api.Data;

public static class DemoDataSeeder
{
    public static async Task SeedAsync(
        AppDbContext dbContext,
        IConfiguration configuration,
        IPasswordHasher<Usuario> passwordHasher,
        CancellationToken cancellationToken = default)
    {
        var email = configuration["DemoUser:Email"]?.Trim().ToLowerInvariant();
        var password = configuration["DemoUser:Password"];
        var name = configuration["DemoUser:Name"]?.Trim();

        if (string.IsNullOrWhiteSpace(email) ||
            string.IsNullOrWhiteSpace(password) ||
            string.IsNullOrWhiteSpace(name))
        {
            throw new InvalidOperationException(
                "Configure DemoUser:Email, DemoUser:Password e DemoUser:Name no ambiente de desenvolvimento.");
        }

        var usuarioExistente = await dbContext.Usuarios
            .Include(usuario => usuario.Pessoa)
            .SingleOrDefaultAsync(usuario => usuario.Email == email, cancellationToken);
        if (usuarioExistente is not null)
        {
            await GarantirContasPainelDemonstracao(dbContext, usuarioExistente.Pessoa, cancellationToken);
            if (!usuarioExistente.DadosDemonstracaoSemeados)
            {
                AdicionarTransacoesDemonstracao(dbContext, usuarioExistente.Pessoa);
                usuarioExistente.DadosDemonstracaoSemeados = true;
                await dbContext.SaveChangesAsync(cancellationToken);
            }

            if (!usuarioExistente.PainelDemonstracaoSemeado)
            {
                AdicionarDadosPainelDemonstracao(dbContext, usuarioExistente.Pessoa);
                usuarioExistente.PainelDemonstracaoSemeado = true;
                await dbContext.SaveChangesAsync(cancellationToken);
            }

            return;
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        usuarioExistente = await dbContext.Usuarios
            .Include(usuario => usuario.Pessoa)
            .SingleOrDefaultAsync(usuario => usuario.Email == email, cancellationToken);
        if (usuarioExistente is not null)
        {
            await transaction.RollbackAsync(cancellationToken);
            return;
        }

        var pessoa = new Pessoa
        {
            Nome = name,
            Cpf = "000.000.000-00"
        };
        var usuarioDemo = new Usuario
        {
            Email = email,
            EhDemonstracao = true,
            DadosDemonstracaoSemeados = true,
            PainelDemonstracaoSemeado = true,
            Pessoa = pessoa
        };
        usuarioDemo.SenhaHash = passwordHasher.HashPassword(usuarioDemo, password);

        dbContext.Usuarios.Add(usuarioDemo);
        AdicionarTransacoesDemonstracao(dbContext, pessoa);
        dbContext.Investimentos.AddRange(
            new Investimento
            {
                Ativo = "Tesouro Selic 2029",
                ValorAplicado = 12500m,
                TaxaRendimento = 10.5m,
                DataAplicacao = new DateTime(2026, 1, 15, 12, 0, 0, DateTimeKind.Utc),
                Tipo = TipoInvestimento.RendaFixa,
                Pessoa = pessoa
            },
            new Investimento
            {
                Ativo = "CDB Banco Horizonte",
                ValorAplicado = 8200m,
                TaxaRendimento = 11.2m,
                DataAplicacao = new DateTime(2026, 4, 3, 12, 0, 0, DateTimeKind.Utc),
                Tipo = TipoInvestimento.RendaFixa,
                Pessoa = pessoa
            },
            new Investimento
            {
                Ativo = "ITUB4",
                ValorAplicado = 4600m,
                TaxaRendimento = 8.4m,
                DataAplicacao = new DateTime(2026, 8, 21, 12, 0, 0, DateTimeKind.Utc),
                Tipo = TipoInvestimento.Acoes,
                Pessoa = pessoa
            });

        AdicionarDadosPainelDemonstracao(dbContext, pessoa);

        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    private static void AdicionarTransacoesDemonstracao(AppDbContext dbContext, Pessoa pessoa)
    {
        var entradas = new[]
        {
            new { Descricao = "Projeto Aurora", Detalhe = "Pagamento recebido via Pix", Categoria = "Freelance", Valor = 2500m, Data = 25 },
            new { Descricao = "Salário", Detalhe = "Crédito mensal", Categoria = "Salário", Valor = 10000m, Data = 5 }
        };
        var saidas = new[]
        {
            new { Descricao = "Mercado Natural", Detalhe = "Compra no débito", Categoria = "Alimentação", Conta = "Nubank", Valor = 340m, Dia = 28 },
            new { Descricao = "Restaurante Maní", Detalhe = "Compra no débito", Categoria = "Alimentação", Conta = "Nubank", Valor = 280m, Dia = 24 },
            new { Descricao = "Uber", Detalhe = "Transporte por aplicativo", Categoria = "Transporte", Conta = "Nubank", Valor = 85m, Dia = 22 },
            new { Descricao = "Compra pessoal", Detalhe = "Pagamento via Pix", Categoria = "Estilo de vida", Conta = "Nubank", Valor = 670m, Dia = 21 },
            new { Descricao = "Plano de saúde", Detalhe = "Débito automático", Categoria = "Saúde", Conta = "Itaú", Valor = 700m, Dia = 20 },
            new { Descricao = "Supermercado Pão de Açúcar", Detalhe = "Compra no débito", Categoria = "Alimentação", Conta = "Nubank", Valor = 620m, Dia = 19 },
            new { Descricao = "Posto Ipiranga", Detalhe = "Abastecimento", Categoria = "Transporte", Conta = "Itaú", Valor = 500m, Dia = 18 },
            new { Descricao = "Telefonia", Detalhe = "Débito automático", Categoria = "Outros", Conta = "Itaú", Valor = 200m, Dia = 17 },
            new { Descricao = "Conta de água", Detalhe = "Débito automático", Categoria = "Moradia", Conta = "Itaú", Valor = 450m, Dia = 16 },
            new { Descricao = "Farmácia", Detalhe = "Compra no débito", Categoria = "Saúde", Conta = "Nubank", Valor = 200m, Dia = 15 },
            new { Descricao = "Café do bairro", Detalhe = "Compra no crédito", Categoria = "Alimentação", Conta = "Nubank", Valor = 400m, Dia = 14 },
            new { Descricao = "Aluguel", Detalhe = "Pagamento mensal", Categoria = "Moradia", Conta = "Itaú", Valor = 900m, Dia = 13 },
            new { Descricao = "Streaming", Detalhe = "Assinatura mensal", Categoria = "Estilo de vida", Conta = "Nubank", Valor = 450m, Dia = 12 },
            new { Descricao = "Corrida por aplicativo", Detalhe = "Transporte por aplicativo", Categoria = "Transporte", Conta = "Itaú", Valor = 195m, Dia = 11 },
            new { Descricao = "Papelaria", Detalhe = "Material de trabalho", Categoria = "Outros", Conta = "Nubank", Valor = 400m, Dia = 10 },
            new { Descricao = "Compra para casa", Detalhe = "Pagamento via Pix", Categoria = "Moradia", Conta = "Itaú", Valor = 1450m, Dia = 9 }
        };

        dbContext.Transacoes.AddRange(
            entradas.Select(item => new Transacao
            {
                Descricao = item.Descricao,
                Detalhe = item.Detalhe,
                Valor = item.Valor,
                Tipo = TipoTransacao.Entrada,
                Categoria = item.Categoria,
                Conta = "Nubank",
                Status = StatusTransacao.Recebido,
                Data = new DateTime(2026, 9, item.Data),
                Pessoa = pessoa
            })
            .Concat(saidas.Select(item => new Transacao
            {
                Descricao = item.Descricao,
                Detalhe = item.Detalhe,
                Valor = item.Valor,
                Tipo = TipoTransacao.Saida,
                Categoria = item.Categoria,
                Conta = item.Conta,
                Status = StatusTransacao.Pago,
                Data = new DateTime(2026, 9, item.Dia),
                Pessoa = pessoa
            }))
            .Append(new Transacao
            {
                Descricao = "Aporte mensal",
                Detalhe = "Conta → carteira de investimentos",
                Valor = 2450m,
                Tipo = TipoTransacao.Transferencia,
                Categoria = "Investimentos",
                Conta = "Nubank",
                Status = StatusTransacao.Transferido,
                Data = new DateTime(2026, 9, 30),
                Pessoa = pessoa
            }));
    }

    private static async Task GarantirContasPainelDemonstracao(
        AppDbContext dbContext,
        Pessoa pessoa,
        CancellationToken cancellationToken)
    {
        var contasTeste = await dbContext.ContasFinanceiras
            .Where(conta =>
                conta.PessoaId == pessoa.Id &&
                (conta.Nome == "teste" || conta.Nome == "Test"))
            .ToListAsync(cancellationToken);
        if (contasTeste.Count > 0)
        {
            dbContext.ContasFinanceiras.RemoveRange(contasTeste);
        }

        var padroes = new[]
        {
            new { Nome = "Nubank", Saldo = 5495m, Icone = "wallet", Cor = "#8b5cf6" },
            new { Nome = "Itaú", Saldo = 10625m, Icone = "landmark", Cor = "#147d5a" },
            new { Nome = "Carteira", Saldo = 480m, Icone = "banknote", Cor = "#b58a4a" }
        };

        foreach (var padrao in padroes)
        {
            var conta = await dbContext.ContasFinanceiras
                .SingleOrDefaultAsync(
                    item => item.PessoaId == pessoa.Id && item.Nome == padrao.Nome,
                    cancellationToken);
            if (conta is null)
            {
                dbContext.ContasFinanceiras.Add(new ContaFinanceira
                {
                    Nome = padrao.Nome,
                    SaldoBase = padrao.Saldo,
                    DataSaldoBase = new DateTime(2026, 9, 1),
                    Icone = padrao.Icone,
                    Cor = padrao.Cor,
                    Pessoa = pessoa
                });
            }
            else
            {
                if (string.IsNullOrWhiteSpace(conta.Icone)) conta.Icone = padrao.Icone;
                if (string.IsNullOrWhiteSpace(conta.Cor)) conta.Cor = padrao.Cor;
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private static void AdicionarDadosPainelDemonstracao(AppDbContext dbContext, Pessoa pessoa)
    {
        AjustarTransacaoDemonstracao(dbContext, pessoa.Id, "Compra pessoal", 650m, 670m);
        AjustarTransacaoDemonstracao(dbContext, pessoa.Id, "Farmácia", 300m, 200m);
        AjustarTransacaoDemonstracao(dbContext, pessoa.Id, "Café do bairro", 150m, 400m);
        AjustarTransacaoDemonstracao(dbContext, pessoa.Id, "Academia", 700m, 195m, "Transporte");
        AjustarTransacaoDemonstracao(dbContext, pessoa.Id, "Compra para casa", 1115m, 1450m);

        dbContext.ContasFinanceiras.AddRange(
            new ContaFinanceira
            {
                Nome = "Nubank",
                SaldoBase = 5495m,
                DataSaldoBase = new DateTime(2026, 9, 1),
                Icone = "wallet",
                Cor = "#8b5cf6",
                Pessoa = pessoa
            },
            new ContaFinanceira
            {
                Nome = "Itaú",
                SaldoBase = 10625m,
                DataSaldoBase = new DateTime(2026, 9, 1),
                Icone = "landmark",
                Cor = "#147d5a",
                Pessoa = pessoa
            },
            new ContaFinanceira
            {
                Nome = "Carteira",
                SaldoBase = 480m,
                DataSaldoBase = new DateTime(2026, 9, 1),
                Icone = "banknote",
                Cor = "#b58a4a",
                Pessoa = pessoa
            });

        dbContext.MetasFinanceiras.AddRange(
            new MetaFinanceira
            {
                Nome = "Reserva de emergência",
                ValorAtual = 25000m,
                ValorAlvo = 30000m,
                Icone = "shield",
                Pessoa = pessoa
            },
            new MetaFinanceira
            {
                Nome = "Próxima viagem",
                ValorAtual = 6000m,
                ValorAlvo = 12000m,
                Icone = "plane",
                Pessoa = pessoa
            });

        dbContext.OrcamentosMensais.Add(new OrcamentoMensal
        {
            Mes = new DateTime(2026, 9, 1),
            ValorLimite = 8500m,
            Pessoa = pessoa
        });

        var patrimonio = new[]
        {
            (new DateTime(2026, 4, 30), 78400m),
            (new DateTime(2026, 5, 31), 84200m),
            (new DateTime(2026, 6, 30), 88800m),
            (new DateTime(2026, 7, 31), 94300m),
            (new DateTime(2026, 8, 31), 99242m),
            (new DateTime(2026, 9, 30), 104780m)
        };
        dbContext.HistoricoPatrimonial.AddRange(patrimonio.Select(item => new PatrimonioHistorico
        {
            DataReferencia = item.Item1,
            Valor = item.Item2,
            Pessoa = pessoa
        }));

        dbContext.Investimentos.AddRange(
            new Investimento
            {
                Ativo = "Tesouro IPCA+ 2035",
                ValorAplicado = 18450m,
                TaxaRendimento = 6.2m,
                DataAplicacao = new DateTime(2026, 2, 10, 12, 0, 0, DateTimeKind.Utc),
                Tipo = TipoInvestimento.RendaFixa,
                Pessoa = pessoa
            },
            new Investimento
            {
                Ativo = "CDB liquidez diária",
                ValorAplicado = 22700m,
                TaxaRendimento = 11.1m,
                DataAplicacao = new DateTime(2026, 3, 10, 12, 0, 0, DateTimeKind.Utc),
                Tipo = TipoInvestimento.RendaFixa,
                Pessoa = pessoa
            },
            new Investimento
            {
                Ativo = "IVVB11",
                ValorAplicado = 20000m,
                TaxaRendimento = 8.0m,
                DataAplicacao = new DateTime(2026, 5, 10, 12, 0, 0, DateTimeKind.Utc),
                Tipo = TipoInvestimento.FundosImobiliarios,
                Pessoa = pessoa
            });
    }

    private static void AjustarTransacaoDemonstracao(
        AppDbContext dbContext,
        int pessoaId,
        string descricaoOriginal,
        decimal valorOriginal,
        decimal valorNovo,
        string? categoriaNova = null)
    {
        var transacao = dbContext.Transacoes.Local
            .FirstOrDefault(item =>
                item.PessoaId == pessoaId &&
                item.Descricao == descricaoOriginal &&
                item.Valor == valorOriginal);
        if (transacao is null)
        {
            transacao = dbContext.Transacoes
                .FirstOrDefault(item =>
                    item.PessoaId == pessoaId &&
                    item.Descricao == descricaoOriginal &&
                    item.Valor == valorOriginal);
        }

        if (transacao is null)
        {
            return;
        }

        transacao.Valor = valorNovo;
        if (categoriaNova is not null)
        {
            transacao.Categoria = categoriaNova;
            transacao.Detalhe = "Transporte por aplicativo";
            transacao.Descricao = "Corrida por aplicativo";
        }
    }
}
