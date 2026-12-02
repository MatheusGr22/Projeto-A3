using Microsoft.EntityFrameworkCore;
using Lastro.Api.Models;

namespace Lastro.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Pessoa> Pessoas => Set<Pessoa>();
    public DbSet<Investimento> Investimentos => Set<Investimento>();
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Transacao> Transacoes => Set<Transacao>();
    public DbSet<ContaFinanceira> ContasFinanceiras => Set<ContaFinanceira>();
    public DbSet<MetaFinanceira> MetasFinanceiras => Set<MetaFinanceira>();
    public DbSet<PatrimonioHistorico> HistoricoPatrimonial => Set<PatrimonioHistorico>();
    public DbSet<OrcamentoMensal> OrcamentosMensais => Set<OrcamentoMensal>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Usuario>(entity =>
        {
            entity.HasIndex(usuario => usuario.Email).IsUnique();
            entity.HasIndex(usuario => usuario.PessoaId).IsUnique();
            entity.Property(usuario => usuario.Email).IsRequired();
            entity.Property(usuario => usuario.SenhaHash).IsRequired();
            entity.HasOne(usuario => usuario.Pessoa)
                .WithOne(pessoa => pessoa.Usuario)
                .HasForeignKey<Usuario>(usuario => usuario.PessoaId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Transacao>(entity =>
        {
            entity.Property(transacao => transacao.Valor).HasPrecision(18, 2);
            entity.Property(transacao => transacao.Descricao).HasMaxLength(120).IsRequired();
            entity.Property(transacao => transacao.Detalhe).HasMaxLength(180);
            entity.Property(transacao => transacao.Categoria).HasMaxLength(60).IsRequired();
            entity.Property(transacao => transacao.Conta).HasMaxLength(60).IsRequired();
            entity.HasIndex(transacao => new { transacao.PessoaId, transacao.Data });
            entity.HasOne(transacao => transacao.Pessoa)
                .WithMany(pessoa => pessoa.Transacoes)
                .HasForeignKey(transacao => transacao.PessoaId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ContaFinanceira>(entity =>
        {
            entity.Property(conta => conta.Nome).HasMaxLength(60).IsRequired();
            entity.Property(conta => conta.SaldoBase).HasPrecision(18, 2);
            entity.Property(conta => conta.Descricao).HasMaxLength(180);
            entity.Property(conta => conta.Icone).HasMaxLength(30).IsRequired();
            entity.Property(conta => conta.Cor).HasMaxLength(20).IsRequired();
            entity.HasIndex(conta => new { conta.PessoaId, conta.Nome }).IsUnique();
            entity.HasOne(conta => conta.Pessoa)
                .WithMany(pessoa => pessoa.ContasFinanceiras)
                .HasForeignKey(conta => conta.PessoaId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<MetaFinanceira>(entity =>
        {
            entity.Property(meta => meta.Nome).HasMaxLength(80).IsRequired();
            entity.Property(meta => meta.Icone).HasMaxLength(30).IsRequired();
            entity.Property(meta => meta.ValorAlvo).HasPrecision(18, 2);
            entity.Property(meta => meta.ValorAtual).HasPrecision(18, 2);
            entity.HasIndex(meta => meta.PessoaId);
            entity.HasOne(meta => meta.Pessoa)
                .WithMany(pessoa => pessoa.MetasFinanceiras)
                .HasForeignKey(meta => meta.PessoaId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PatrimonioHistorico>(entity =>
        {
            entity.Property(ponto => ponto.Valor).HasPrecision(18, 2);
            entity.HasIndex(ponto => new { ponto.PessoaId, ponto.DataReferencia }).IsUnique();
            entity.HasOne(ponto => ponto.Pessoa)
                .WithMany(pessoa => pessoa.HistoricoPatrimonial)
                .HasForeignKey(ponto => ponto.PessoaId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<OrcamentoMensal>(entity =>
        {
            entity.Property(orcamento => orcamento.ValorLimite).HasPrecision(18, 2);
            entity.HasIndex(orcamento => new { orcamento.PessoaId, orcamento.Mes }).IsUnique();
            entity.HasOne(orcamento => orcamento.Pessoa)
                .WithMany(pessoa => pessoa.OrcamentosMensais)
                .HasForeignKey(orcamento => orcamento.PessoaId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Pessoa>().HasData(
            new Pessoa { Id = 1, Nome = "Matheus Santos", Cpf = "123.456.789-00" },
            new Pessoa { Id = 2, Nome = "Célia Rodrigues", Cpf = "987.654.321-11" }
        );
    }
}