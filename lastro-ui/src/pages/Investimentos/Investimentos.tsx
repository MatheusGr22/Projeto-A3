import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartNoAxesCombined,
  Check,
  CircleHelp,
  ChevronDown,
  Download,
  Landmark,
  Menu,
  Plus,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { Sidebar } from '../../components/Sibebar';
import { ChartHelp } from '../../components/ChartHelp';
import { useAuth } from '../../auth/useAuth';
import { useCountUp } from '../../hooks/useCountUp';
import bellIcon from '../../assets/dashboard/bell.svg';
import indicatorIcon from '../../assets/dashboard/indicator.svg';
import lockKeyholeIcon from '../../assets/dashboard/lock-keyhole.svg';
import {
  formatarMoeda,
  nomeTipoInvestimento,
  useInvestimentos,
  criarInvestimento,
  type Investimento,
  type InvestimentoInput,
} from '../../services/investimentos';
import './Investimentos.css';

const today = new Date();
const currentDate = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(today);

const assetTypes: Investimento['tipo'][] = [
  'RendaFixa',
  'Acoes',
  'FundosImobiliarios',
  'Criptomoedas',
];
const assetFilters: Array<{ value: Investimento['tipo'] | 'Todos'; label: string }> = [
  { value: 'Todos', label: 'Todos os ativos' },
  { value: 'RendaFixa', label: 'Renda fixa' },
  { value: 'Acoes', label: 'Ações' },
  { value: 'FundosImobiliarios', label: 'Fundos' },
  { value: 'Criptomoedas', label: 'Cripto' },
];

const coresTiposInvestimento: Record<Investimento['tipo'], string> = {
  RendaFixa: '#2e7758',
  Acoes: '#94b8a2',
  FundosImobiliarios: '#c4d5c7',
  Criptomoedas: '#d2a84a',
};

export function Investimentos() {
  const { user } = useAuth();
  const { investimentos, isLoading, error, reload } = useInvestimentos();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<Investimento['tipo'] | 'Todos'>('Todos');
  const [periodoGrafico, setPeriodoGrafico] = useState<'6m' | '1y' | 'all'>('6m');
  const [modalAberto, setModalAberto] = useState(false);
  const [menuTipoAberto, setMenuTipoAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState<InvestimentoInput>({
    ativo: '',
    valorAplicado: 0,
    taxaRendimento: 0,
    tipo: 'RendaFixa',
    dataAplicacao: new Date().toISOString().slice(0, 10),
  });
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const capitalAplicado = investimentos.reduce((total, item) => total + item.valorAplicado, 0);
  const rendimentoAnual = investimentos.reduce(
    (total, item) => total + item.rendimentoAnualEstimado,
    0,
  );
  const taxaMediaAnual = capitalAplicado > 0 ? (rendimentoAnual / capitalAplicado) * 100 : 0;
  const capitalAnimado = useCountUp(capitalAplicado, !isLoading && !error);
  const ativosAnimados = useCountUp(investimentos.length, !isLoading && !error);
  const rendimentoAnimado = useCountUp(rendimentoAnual, !isLoading && !error);
  const taxaAnimada = useCountUp(taxaMediaAnual, !isLoading && !error);
  const investimentosFiltrados = investimentos.filter(
    (item) => selectedType === 'Todos' || item.tipo === selectedType,
  );
  const distribuicao = assetTypes.map((tipo) => {
    const total = investimentos
      .filter((item) => item.tipo === tipo)
      .reduce((sum, item) => sum + item.valorAplicado, 0);
    return {
      tipo,
      total,
      percentual: capitalAplicado > 0 ? (total / capitalAplicado) * 100 : 0,
      cor: coresTiposInvestimento[tipo],
    };
  });
  const datasInvestimentos = investimentos.map((item) => new Date(item.dataAplicacao));
  const ultimoAporte = datasInvestimentos.length > 0
    ? datasInvestimentos.reduce((ultima, data) => data > ultima ? data : ultima)
    : new Date();
  const primeiroAporte = datasInvestimentos.length > 0
    ? datasInvestimentos.reduce((primeira, data) => data < primeira ? data : primeira)
    : new Date();
  const numeroMeses = periodoGrafico === '6m'
    ? 6
    : periodoGrafico === '1y'
      ? 12
      : datasInvestimentos.length > 0
        ? Math.max(1, (ultimoAporte.getFullYear() - primeiroAporte.getFullYear()) * 12
          + ultimoAporte.getMonth() - primeiroAporte.getMonth() + 1)
        : 6;
  const inicioGrafico = periodoGrafico === 'all'
    ? new Date(primeiroAporte.getFullYear(), primeiroAporte.getMonth(), 1)
    : new Date(ultimoAporte.getFullYear(), ultimoAporte.getMonth() - numeroMeses + 1, 1);
  const desempenhoData = datasInvestimentos.length === 0
    ? []
    : Array.from({ length: numeroMeses }, (_, indice) => {
        const data = new Date(inicioGrafico.getFullYear(), inicioGrafico.getMonth() + indice, 1);
        const mesesPassados = periodoGrafico === 'all'
          ? (data.getFullYear() - primeiroAporte.getFullYear()) * 12
            + data.getMonth() - primeiroAporte.getMonth()
          : indice;
        return {
          mes: new Intl.DateTimeFormat('pt-BR', { month: 'short' })
            .format(data)
            .replace('.', ''),
          carteira: Number(((Math.pow(1 + taxaMediaAnual / 100, mesesPassados / 12) - 1) * 100).toFixed(2)),
          cdi: Number(((Math.pow(1.1365, mesesPassados / 12) - 1) * 100).toFixed(2)),
        };
      });

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Investimentos | Lastro';

    return () => {
      document.title = previousTitle;
    };
  }, []);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
    menuTriggerRef.current?.focus();
  }, []);

  async function salvarInvestimento(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSalvando(true);
    try {
      await criarInvestimento(form);
      toast.success('Aporte registrado com sucesso!');
      setModalAberto(false);
      setForm({
        ativo: '',
        valorAplicado: 0,
        taxaRendimento: 0,
        tipo: 'RendaFixa',
        dataAplicacao: new Date().toISOString().slice(0, 10),
      });
      reload();
    } catch {
      toast.error('Não foi possível registrar o aporte.');
    } finally {
      setSalvando(false);
    }
  }

  function exportarInvestimentos() {
    const linhas = investimentosFiltrados.map((item) => [
      item.ativo,
      nomeTipoInvestimento[item.tipo],
      formatarMoeda(item.valorAplicado),
      `${item.taxaRendimento.toLocaleString('pt-BR')}%`,
      formatarMoeda(item.rendimentoAnualEstimado),
      new Intl.DateTimeFormat('pt-BR').format(new Date(item.dataAplicacao)),
    ]);
    const cabecalho = ['Ativo', 'Classe', 'Capital aplicado', 'Taxa anual', 'Rendimento anual estimado', 'Data da aplicação'];
    const csv = [cabecalho, ...linhas]
      .map((linha) => linha.map((valor) => `"${String(valor).replaceAll('"', '""')}"`).join(';'))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'investimentos-lastro.csv';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Exportação concluída com sucesso!');
  }

  return (
    <div className="lastro-dashboard investments-dashboard">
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
            <span className="dashboard-breadcrumb__current">Investimentos</span>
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

        <div className="dashboard-content investments-content">
          <section className="investments-heading" aria-labelledby="investments-title">
            <div>
              <p className="dashboard-eyebrow">CADA PASSO CONSTRÓI O AMANHÃ.</p>
              <h1 id="investments-title">Seu futuro cria raízes aqui.</h1>
              <p className="dashboard-description">
                Uma visão clara do que você investe e de como seu dinheiro evolui.
              </p>
            </div>
            <div className="investments-actions">
              <button
                className="investments-button investments-button--secondary"
                type="button"
                disabled={isLoading || investimentosFiltrados.length === 0}
                onClick={exportarInvestimentos}
              >
                <Download size={15} aria-hidden="true" />
                Exportar
              </button>
              <button
                className="investments-button investments-button--primary"
                type="button"
                onClick={() => setModalAberto(true)}
              >
                <Plus size={15} aria-hidden="true" />
                Registrar aporte
              </button>
            </div>
          </section>

          <section className="investments-summary" aria-label="Resumo dos investimentos">
            <article className="investment-summary-card investment-summary-card--featured">
              <div className="investment-summary-card__label">
                <span>Total investido hoje</span>
                <Sprout size={17} aria-hidden="true" />
              </div>
              <p className="investment-summary-card__value">{isLoading ? '…' : error ? '—' : formatarMoeda(capitalAnimado)}</p>
              <p className="investment-summary-card__context">Soma dos valores aplicados</p>
            </article>

            <article className="investment-summary-card">
              <div className="investment-summary-card__label">
                <span>Ativos na carteira</span>
                <Landmark size={17} aria-hidden="true" />
              </div>
              <p className="investment-summary-card__value">{isLoading ? '…' : error ? '—' : Math.round(ativosAnimados)}</p>
              <p className="investment-summary-card__context">Aplicações registradas</p>
            </article>

            <article className="investment-summary-card">
              <div className="investment-summary-card__label">
                <span>Rendimento anual estimado</span>
                <TrendingUp size={17} aria-hidden="true" />
              </div>
              <p className="investment-summary-card__value">{isLoading ? '…' : error ? '—' : formatarMoeda(rendimentoAnimado)}</p>
              <p className="investment-summary-card__context">Estimativa, não rendimento realizado</p>
            </article>

            <article className="investment-summary-card">
              <div className="investment-summary-card__label">
                <span>Taxa anual média</span>
                <ChartNoAxesCombined size={17} aria-hidden="true" />
              </div>
              <p className="investment-summary-card__value">{isLoading ? '…' : error ? '—' : `${taxaAnimada.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`}</p>
              <p className="investment-summary-card__context">Ponderada pelo capital aplicado</p>
            </article>
          </section>

          <section className="investments-analysis" aria-label="Análise da carteira">
            <article className="investments-panel investments-performance">
              <div className="investments-panel__heading">
                <div>
                  <h2>
                    Consistência que rende
                    <ChartHelp
                      title="Rentabilidade da carteira"
                      description="Compara a rentabilidade estimada da sua carteira com o CDI no período selecionado. Quanto maior a linha, maior o resultado percentual estimado; as linhas permitem comparar os dois desempenhos."
                    />
                  </h2>
                  <p>Rentabilidade estimada acumulada no período</p>
                </div>
                <div className="investments-periods" role="group" aria-label="Período do gráfico">
                  <button className={periodoGrafico === '6m' ? 'is-active' : ''} type="button" aria-pressed={periodoGrafico === '6m'} onClick={() => setPeriodoGrafico('6m')}>6 meses</button>
                  <button className={periodoGrafico === '1y' ? 'is-active' : ''} type="button" aria-pressed={periodoGrafico === '1y'} onClick={() => setPeriodoGrafico('1y')}>1 ano</button>
                  <button className={periodoGrafico === 'all' ? 'is-active' : ''} type="button" aria-pressed={periodoGrafico === 'all'} onClick={() => setPeriodoGrafico('all')}>Tudo</button>
                </div>
              </div>

              <div className="investments-chart-legend">
                <span><i className="investments-chart-legend__portfolio" /> Sua carteira</span>
                <span><i className="investments-chart-legend__benchmark" /> CDI</span>
              </div>

              {error ? (
                <div className="investments-empty-chart" role="alert">{error}</div>
              ) : isLoading ? (
                <div className="investments-empty-chart" role="status">Carregando seus investimentos…</div>
              ) : desempenhoData.length === 0 ? (
                <div className="investments-empty-chart">Nenhum aporte registrado.</div>
              ) : (
                <div className="investments-line-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={desempenhoData} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                      <CartesianGrid vertical={false} stroke="#edf0ec" />
                      <XAxis
                        dataKey="mes"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#78817c', fontSize: 9 }}
                        dy={7}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#78817c', fontSize: 9 }}
                        tickFormatter={(value) => `${value}%`}
                        width={48}
                        domain={[0, 'auto']}
                      />
                      <Tooltip
                        formatter={(value, name) => [
                          `${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`,
                          name === 'carteira' ? 'Sua carteira' : 'CDI',
                        ]}
                        contentStyle={{ border: '1px solid #e3e8e2', borderRadius: 8, fontSize: 10 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="carteira"
                        stroke="#14835e"
                        strokeWidth={2}
                        dot={{ r: 2.5, fill: '#14835e', strokeWidth: 1, stroke: '#fff' }}
                        activeDot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="cdi"
                        stroke="#b9cbb0"
                        strokeWidth={1.5}
                        strokeDasharray="5 5"
                        dot={false}
                        activeDot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>

            <article className="investments-panel investments-allocation">
              <div className="investments-panel__heading">
                <div>
                  <h2>
                    Uma carteira, diferentes caminhos
                    <ChartHelp
                      title="Distribuição da carteira"
                      description="Mostra como o capital aplicado está dividido por classe de ativo. Cada fatia representa uma parte da carteira em reais e a porcentagem informa sua participação no total."
                    />
                  </h2>
                  <p>Distribuição por classe de ativo</p>
                </div>
              </div>

              <div className="investments-allocation__body">
                <div
                  className="investments-allocation__chart"
                  role="img"
                  aria-label="Distribuição da carteira por classe de ativo"
                >
                  {capitalAplicado > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={distribuicao}
                          dataKey="total"
                          nameKey="tipo"
                          cx="50%"
                          cy="50%"
                          innerRadius={42}
                          outerRadius={66}
                          startAngle={90}
                          endAngle={-270}
                          stroke="#fff"
                          strokeWidth={2}
                        >
                          {distribuicao.map((item) => (
                            <Cell key={item.tipo} fill={item.cor} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value) => formatarMoeda(Number(value))}
                          contentStyle={{ border: '1px solid #e3e8e2', borderRadius: 8, fontSize: 10 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="investments-allocation__empty" role="status">
                      {isLoading
                        ? 'Carregando sua carteira…'
                        : error
                          ? 'Não foi possível carregar a carteira.'
                          : 'Nenhum aporte registrado. Adicione um investimento para visualizar a distribuição.'}
                    </div>
                  )}
                  {capitalAplicado > 0 && (
                    <div className="investments-allocation__center">
                      <span>SUA CARTEIRA</span>
                        <strong>{investimentos.length}</strong>
                        <span>ativos</span>
                    </div>
                  )}
                </div>
                <ul className="investments-allocation__legend">
                  {distribuicao.map(({ tipo, percentual, total, cor }) => (
                    <li key={tipo}>
                      <span
                        className="investments-allocation__dot"
                        style={{ backgroundColor: cor }}
                        aria-hidden="true"
                      />
                      <span>{nomeTipoInvestimento[tipo]}</span>
                      <strong>{isLoading ? '…' : error ? '—' : `${percentual.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% · ${formatarMoeda(total)}`}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </section>

          <section className="investments-holdings" aria-labelledby="investments-holdings-title">
            <header className="investments-holdings__heading">
              <div>
                <h2 id="investments-holdings-title">Sua carteira em detalhes</h2>
                <p>Investimentos vinculados ao usuário autenticado</p>
              </div>
              <div className="investments-filters" role="group" aria-label="Filtrar por classe de ativo">
                {assetFilters.map(({ value, label }) => (
                  <button
                    className={selectedType === value ? 'is-active' : undefined}
                    type="button"
                    key={value}
                    aria-pressed={selectedType === value}
                    onClick={() => setSelectedType(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </header>

            <div className="investments-table-scroll">
              <table className="investments-table">
                <thead>
                  <tr>
                    <th scope="col">Ativo / classe</th>
                    <th scope="col">Capital aplicado</th>
                    <th scope="col">Rendimento anual estimado</th>
                    <th scope="col">Taxa anual</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Data da aplicação</th>
                  </tr>
                </thead>
                <tbody>
                  {error ? (
                    <tr><td colSpan={6} role="alert">{error}</td></tr>
                  ) : isLoading ? (
                    <tr><td colSpan={6} role="status">Carregando investimentos…</td></tr>
                  ) : investimentosFiltrados.length === 0 ? (
                    <tr><td colSpan={6}>Nenhum investimento encontrado para este filtro.</td></tr>
                  ) : investimentosFiltrados.map((item) => (
                    <tr key={item.id}>
                      <td>{item.ativo}</td>
                      <td>{formatarMoeda(item.valorAplicado)}</td>
                      <td>{formatarMoeda(item.rendimentoAnualEstimado)}</td>
                      <td>{item.taxaRendimento.toLocaleString('pt-BR')}%</td>
                      <td>
                        <span className="investments-type-badge">
                          <i
                            className="investments-type-badge__dot"
                            style={{ backgroundColor: coresTiposInvestimento[item.tipo] }}
                            aria-hidden="true"
                          />
                          {nomeTipoInvestimento[item.tipo]}
                        </span>
                      </td>
                      <td>{new Intl.DateTimeFormat('pt-BR').format(new Date(item.dataAplicacao))}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">Total da carteira</th>
                    <td>{error || isLoading ? '—' : formatarMoeda(capitalAplicado)}</td>
                    <td>{error || isLoading ? '—' : formatarMoeda(rendimentoAnual)}</td>
                    <td colSpan={3}>{error ? 'Dados indisponíveis' : 'Valores aplicados registrados na API'}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <p className="investments-disclaimer">
            <CircleHelp size={13} aria-hidden="true" />
            Taxas e rendimentos estimados dependem dos dados registrados e não representam garantia de resultados.
          </p>

          <footer className="dashboard-footer">
            <p>Lastro © {today.getFullYear()} · Dados vinculados à sua conta.</p>
            <p>
              <img src={lockKeyholeIcon} alt="" />
              Sua privacidade em primeiro lugar
            </p>
          </footer>
        </div>
      </main>
      {modalAberto && (
        <div className="investments-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !salvando) setModalAberto(false);
        }}>
          <form className="investments-modal" role="dialog" aria-modal="true" aria-labelledby="investments-modal-title" onSubmit={(event) => void salvarInvestimento(event)}>
            <header>
              <div>
                <h2 id="investments-modal-title">Registrar aporte</h2>
                <p>Cadastre um novo investimento na sua carteira.</p>
              </div>
            </header>
            <label>
              Nome do ativo
              <input required minLength={2} maxLength={120} placeholder="Digite o nome da aplicação" value={form.ativo} onChange={(event) => setForm({ ...form, ativo: event.target.value })} />
            </label>
            <div className="investments-modal__grid">
              <label>
                Valor aplicado (R$)
                <input required type="number" min="0.01" step="0.01" placeholder="Informe o valor aplicado" value={form.valorAplicado || ''} onChange={(event) => setForm({ ...form, valorAplicado: Number(event.target.value) })} />
              </label>
              <label>
                Taxa anual (%)
                <input required type="number" min="0" step="0.01" placeholder="Informe a taxa anual" value={form.taxaRendimento || ''} onChange={(event) => setForm({ ...form, taxaRendimento: Number(event.target.value) })} />
              </label>
            </div>
            <div className="investments-modal__grid">
              <div className="investments-custom-select">
                <span>Tipo</span>
                <button type="button" className="investments-custom-select__trigger" aria-expanded={menuTipoAberto} onClick={() => setMenuTipoAberto((aberto) => !aberto)}>
                  <span>{nomeTipoInvestimento[form.tipo]}</span><ChevronDown size={14} aria-hidden="true" />
                </button>
                {menuTipoAberto && (
                  <div className="investments-custom-select__menu">
                    {assetFilters.filter((item) => item.value !== 'Todos').map((item) => (
                      <button key={item.value} type="button" className={form.tipo === item.value ? 'is-active' : ''} onClick={() => {
                        setForm({ ...form, tipo: item.value as Investimento['tipo'] });
                        setMenuTipoAberto(false);
                      }}>
                        <span>{item.label}</span>{form.tipo === item.value && <Check size={14} aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <label>
                Data da aplicação
                <input required type="date" lang="pt-BR" value={form.dataAplicacao} onChange={(event) => setForm({ ...form, dataAplicacao: event.target.value })} />
              </label>
            </div>
            <footer>
              <button className="investments-button investments-button--secondary" type="button" disabled={salvando} onClick={() => setModalAberto(false)}>Cancelar</button>
              <button className="investments-button investments-button--primary" type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Registrar aporte'}</button>
            </footer>
          </form>
        </div>
      )}
    </div>
  );
}
