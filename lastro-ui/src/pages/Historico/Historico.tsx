import { useCallback, useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import toast from 'react-hot-toast';
import { Sidebar } from '../../components/Sibebar';
import { useAuth } from '../../auth/useAuth';
import {
  formatarMoeda,
  nomeTipoInvestimento,
  useInvestimentos,
} from '../../services/investimentos';
import arrowDownLeftIcon from '../../assets/dashboard/arrow-down-left.svg';
import bellIcon from '../../assets/dashboard/bell.svg';
import calendarDaysIcon from '../../assets/dashboard/calendar-days.svg';
import indicatorIcon from '../../assets/dashboard/indicator.svg';
import walletIcon from '../../assets/dashboard/wallet.svg';
import downloadIcon from '../../assets/historico/download.svg';
import piggyBankIcon from '../../assets/historico/piggy-bank.svg';
import chartMarkerRevenueIcon from '../../assets/historico/chart-marker-revenue.svg';
import trophyIcon from '../../assets/historico/trophy.svg';
import circleCheckIcon from '../../assets/historico/circle-check.svg';
import lockKeyholeIcon from '../../assets/dashboard/lock-keyhole.svg';
import './Historico.css';

const today = new Date();
const currentDate = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(today);

export function Historico() {
  const { user } = useAuth();
  const { investimentos, isLoading, error } = useInvestimentos();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [inicioPeriodo, setInicioPeriodo] = useState('');
  const [fimPeriodo, setFimPeriodo] = useState('');
  const [agrupamento, setAgrupamento] = useState<'mensal' | 'trimestral' | 'anual'>('mensal');
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const investimentosFiltrados = investimentos.filter((item) => {
    const data = new Date(item.dataAplicacao);
    const chave = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
    return (!inicioPeriodo || chave >= inicioPeriodo) && (!fimPeriodo || chave <= fimPeriodo);
  });
  const capitalAplicado = investimentosFiltrados.reduce((total, item) => total + item.valorAplicado, 0);
  const rendimentoAnual = investimentosFiltrados.reduce(
    (total, item) => total + item.rendimentoAnualEstimado,
    0,
  );
  const taxaMediaAnual = capitalAplicado > 0 ? (rendimentoAnual / capitalAplicado) * 100 : 0;
  const maiorAporte = [...investimentosFiltrados].sort((a, b) => b.valorAplicado - a.valorAplicado)[0];
  const aportesPorMes = new Map<string, { mes: string; total: number; quantidade: number }>();

  for (const investimento of investimentosFiltrados) {
    const data = new Date(investimento.dataAplicacao);
    const trimestre = Math.floor(data.getMonth() / 3) + 1;
    const chave = agrupamento === 'anual'
      ? String(data.getFullYear())
      : agrupamento === 'trimestral'
        ? `${data.getFullYear()}-T${trimestre}`
        : `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
    const existente = aportesPorMes.get(chave);
    if (existente) {
      existente.total += investimento.valorAplicado;
      existente.quantidade += 1;
    } else {
      aportesPorMes.set(chave, {
        mes: agrupamento === 'anual'
          ? String(data.getFullYear())
          : agrupamento === 'trimestral'
            ? `${trimestre}º tri. ${data.getFullYear()}`
            : new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric' }).format(data),
        total: investimento.valorAplicado,
        quantidade: 1,
      });
    }
  }
  const historicoMensal = [...aportesPorMes.entries()]
    .sort(([mesA], [mesB]) => mesB.localeCompare(mesA))
    .map(([, dados]) => dados);
  const maiorAporteMensal = Math.max(0, ...historicoMensal.map((item) => item.total));

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Histórico financeiro | Lastro';

    return () => {
      document.title = previousTitle;
    };
  }, []);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
    menuTriggerRef.current?.focus();
  }, []);

  function exportarHistorico() {
    const cabecalho = ['Data', 'Ativo', 'Classe', 'Capital aplicado', 'Taxa anual', 'Rendimento anual estimado'];
    const linhas = investimentosFiltrados.map((item) => [
      new Intl.DateTimeFormat('pt-BR').format(new Date(item.dataAplicacao)),
      item.ativo,
      nomeTipoInvestimento[item.tipo],
      formatarMoeda(item.valorAplicado),
      `${item.taxaRendimento.toLocaleString('pt-BR')}%`,
      formatarMoeda(item.rendimentoAnualEstimado),
    ]);
    const csv = [cabecalho, ...linhas]
      .map((linha) => linha.map((valor) => `"${String(valor).replaceAll('"', '""')}"`).join(';'))
      .join('\r\n');
    if (linhas.length === 0) {
      toast.error('Não há dados para exportar com estes filtros.');
      return;
    }
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'historico-financeiro-lastro.csv';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Exportação concluída com sucesso!');
  }

  return (
    <div className="lastro-dashboard history-dashboard">
      <Sidebar isMobileOpen={isSidebarOpen} onMobileClose={closeSidebar} />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-breadcrumb">
            <button
              ref={menuTriggerRef}
              className="dashboard-menu-trigger"
              type="button"
              aria-label={isSidebarOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={isSidebarOpen}
              aria-controls="lastro-sidebar-panel"
              onClick={() => setIsSidebarOpen((isOpen) => !isOpen)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <span>Meu espaço</span>
            <span aria-hidden="true">/</span>
            <span className="dashboard-breadcrumb__current">Histórico financeiro</span>
          </div>

          <div className="dashboard-account-status">
            <span className="dashboard-demo-badge">
              <img src={indicatorIcon} alt="" />
              {user?.ehDemonstracao ? 'Conta de demonstração' : 'Sessão ativa'}
            </span>
            <span className="dashboard-current-date">{currentDate}</span>
            <button className="dashboard-notifications" type="button" aria-label="Notificações">
              <img src={bellIcon} alt="" />
            </button>
          </div>
        </header>

        <div className="dashboard-content history-content">
          <section className="history-heading" aria-labelledby="history-title">
            <div>
              <p className="dashboard-eyebrow">CADA MÊS CONTA UMA HISTÓRIA</p>
              <h1 id="history-title">Acompanhe seus aportes.</h1>
              <p className="dashboard-description">
                Consulte os investimentos e valores aplicados vinculados à sua conta.
              </p>
            </div>
            <button
              className="history-report-button"
              type="button"
              disabled={investimentosFiltrados.length === 0}
              onClick={exportarHistorico}
            >
              <img src={downloadIcon} alt="" />
              Baixar relatório
            </button>
          </section>

          <section className="history-period" aria-label="Período da análise">
            <div className="history-period__range">
              <label className="history-period__date">
                <img src={calendarDaysIcon} alt="" />
                <span>De</span>
                <input type="month" aria-label="Mês inicial" value={inicioPeriodo} onChange={(event) => setInicioPeriodo(event.target.value)} />
              </label>
              <label className="history-period__date">
                <img src={calendarDaysIcon} alt="" />
                <span>Até</span>
                <input type="month" aria-label="Mês final" value={fimPeriodo} onChange={(event) => setFimPeriodo(event.target.value)} />
              </label>
              <button
                className="history-period__clear"
                type="button"
                disabled={!inicioPeriodo && !fimPeriodo}
                onClick={() => { setInicioPeriodo(''); setFimPeriodo(''); }}
              >
                Limpar
              </button>
            </div>
            <div className="range-switch" role="group" aria-label="Agrupamento do período">
              <button className={`range-switch__option${agrupamento === 'mensal' ? ' is-active' : ''}`} type="button" aria-pressed={agrupamento === 'mensal'} onClick={() => setAgrupamento('mensal')}>
                Mensal
              </button>
              <button className={`range-switch__option${agrupamento === 'trimestral' ? ' is-active' : ''}`} type="button" aria-pressed={agrupamento === 'trimestral'} onClick={() => setAgrupamento('trimestral')}>
                Trimestral
              </button>
              <button className={`range-switch__option${agrupamento === 'anual' ? ' is-active' : ''}`} type="button" aria-pressed={agrupamento === 'anual'} onClick={() => setAgrupamento('anual')}>
                Anual
              </button>
            </div>
          </section>

          <section className="dashboard-summary" aria-label="Indicadores do período">
            <article className="summary-card">
              <div className="summary-card__label">
                <span>Capital aplicado</span>
                <img src={arrowDownLeftIcon} alt="" />
              </div>
              <p className="summary-card__value">{isLoading ? '…' : error ? '—' : formatarMoeda(capitalAplicado)}</p>
              <p className="summary-card__context">Soma dos aportes cadastrados</p>
            </article>

            <article className="summary-card">
              <div className="summary-card__label">
                <span>Ativos registrados</span>
                <img src={walletIcon} alt="" />
              </div>
              <p className="summary-card__value">{isLoading ? '…' : error ? '—' : investimentosFiltrados.length}</p>
              <p className="summary-card__context">Na sua carteira</p>
            </article>

            <article className="summary-card summary-card--featured">
              <div className="summary-card__label">
                <span>Rendimento anual estimado</span>
                <img src={walletIcon} alt="" />
              </div>
              <p className="summary-card__value">{isLoading ? '…' : error ? '—' : formatarMoeda(rendimentoAnual)}</p>
              <p className="summary-card__context">Estimativa, não rendimento realizado</p>
            </article>

            <article className="summary-card">
              <div className="summary-card__label">
                <span>Taxa anual média</span>
                <img src={piggyBankIcon} alt="" />
              </div>
              <p className="summary-card__value">{isLoading ? '…' : error ? '—' : `${taxaMediaAnual.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`}</p>
              <p className="summary-card__context">Ponderada pelo capital aplicado</p>
            </article>
          </section>

          <section
            className="dashboard-panels dashboard-panels--analysis history-panels"
            aria-label="Análise histórica"
          >
            <article className="dashboard-panel history-chart-panel">
              <div className="panel-heading">
                <div>
                  <h2>Aportes ao longo do tempo</h2>
                  <p>Aplicações registradas · valores em reais</p>
                </div>
                <div className="range-switch" role="group" aria-label="Dados do gráfico">
                  <button className="range-switch__option is-active" type="button" disabled aria-pressed="true">
                    Aportes
                  </button>
                </div>
              </div>

              <div className="history-chart-legend" aria-label="Legenda">
                <span><img src={chartMarkerRevenueIcon} alt="" /> Capital aplicado</span>
              </div>

              {error ? (
                <div className="history-chart-empty" role="alert">{error}</div>
              ) : isLoading ? (
                <div className="history-chart-empty" role="status">Carregando seus investimentos…</div>
              ) : historicoMensal.length === 0 ? (
                <div className="history-chart-empty">Nenhum aporte registrado.</div>
              ) : (
                <div className="history-month-bars">
                  {historicoMensal.map((item) => (
                    <div className="history-month-bars__row" key={item.mes}>
                      <span>{item.mes}</span>
                      <div className="history-month-bars__track" aria-hidden="true">
                        <span style={{ width: `${(item.total / maiorAporteMensal) * 100}%` }} />
                      </div>
                      <strong>{formatarMoeda(item.total)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </article>

            <article className="dashboard-panel history-insights-panel">
              <div className="panel-heading">
                <div>
                  <h2>O que os números dizem</h2>
                </div>
              </div>

              <div className="history-insight">
                <span className="history-insight__icon">
                  <img src={trophyIcon} alt="" />
                </span>
                <div>
                  <p>Maior aporte individual</p>
                  <strong>{isLoading ? '…' : maiorAporte ? formatarMoeda(maiorAporte.valorAplicado) : '—'}</strong>
                  <span>{maiorAporte?.ativo ?? 'Nenhum aporte registrado'}</span>
                </div>
              </div>

              <div className="history-insight">
                <span className="history-insight__icon">
                  <img src={piggyBankIcon} alt="" />
                </span>
                <div>
                  <p>Classes na carteira</p>
                  <strong>{isLoading ? '…' : new Set(investimentosFiltrados.map((item) => item.tipo)).size}</strong>
                  <span>Tipos de investimento registrados</span>
                </div>
              </div>

              <div className="history-consistency">
                <img src={circleCheckIcon} alt="" />
                <span>O histórico mostra aportes; receitas e despesas não são registradas pela API.</span>
              </div>
            </article>
          </section>

          <section className="history-table-panel" aria-labelledby="history-table-title">
            <header className="history-table-panel__heading">
              <div>
                <h2 id="history-table-title">Aplicações registradas</h2>
                <p>Investimentos vinculados ao seu usuário autenticado.</p>
              </div>
              <span className="history-table-panel__status">{investimentosFiltrados.length} ativo(s)</span>
            </header>

            <div className="history-table-scroll">
              <table className="history-table">
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    <th scope="col">Ativo</th>
                    <th scope="col">Classe</th>
                    <th scope="col">Capital aplicado</th>
                    <th scope="col">Taxa anual</th>
                    <th scope="col">Rendimento anual estimado</th>
                  </tr>
                </thead>
                <tbody>
                  {error ? (
                    <tr><td colSpan={6} role="alert">{error}</td></tr>
                  ) : isLoading ? (
                    <tr><td colSpan={6} role="status">Carregando investimentos…</td></tr>
                  ) : investimentosFiltrados.length === 0 ? (
                    <tr><td colSpan={6}>Nenhum investimento registrado.</td></tr>
                  ) : investimentosFiltrados.map((item) => (
                    <tr key={item.id}>
                      <td>{new Intl.DateTimeFormat('pt-BR').format(new Date(item.dataAplicacao))}</td>
                      <td>{item.ativo}</td>
                      <td>{nomeTipoInvestimento[item.tipo]}</td>
                      <td>{formatarMoeda(item.valorAplicado)}</td>
                      <td>{item.taxaRendimento.toLocaleString('pt-BR')}%</td>
                      <td>{formatarMoeda(item.rendimentoAnualEstimado)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <footer className="dashboard-footer">
            <p>Lastro © {today.getFullYear()} · Dados vinculados à sua conta.</p>
            <p>
              <img src={lockKeyholeIcon} alt="" />
              Sua privacidade em primeiro lugar
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
