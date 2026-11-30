import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  ExternalLink,
  Landmark,
  LockKeyhole,
  Menu,
  Plane,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link } from 'react-router-dom';
import { Sidebar } from '../../components/Sibebar';
import { ChartHelp } from '../../components/ChartHelp';
import { useAuth } from '../../auth/useAuth';
import { useDashboard, type IntervaloDashboard } from '../../services/dashboard';
import { formatarValor, type Transacao } from '../../services/transacoes';
import bellIcon from '../../assets/dashboard/bell.svg';
import indicatorIcon from '../../assets/dashboard/indicator.svg';
import './Home.css';

const categoryColors = ['#14835e', '#4b9472', '#86ad91', '#abc3a2', '#d2ddc7', '#dce4d9'];

const today = new Date();
const currentDate = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(today);

function firstName(name: string | undefined) {
  return name?.replace(/\s*\(demonstração\)\s*/i, '').trim().split(' ')[0] ?? 'você';
}

function shortMonth(date: string) {
  return new Intl.DateTimeFormat('pt-BR', { month: 'short' })
    .format(new Date(`${date.slice(0, 10)}T12:00:00`))
    .replace('.', '');
}

function monthName(periodo: string | undefined) {
  if (!periodo) return 'Carregando…';
  const [year, month] = periodo.split('-').map(Number);
  const formatted = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
    .format(new Date(year, month - 1, 1));
  return formatted.charAt(0).toLocaleUpperCase('pt-BR') + formatted.slice(1);
}

function moverMes(periodo: string, quantidade: number) {
  const base = periodo || new Date().toISOString().slice(0, 7);
  const [ano, mes] = base.split('-').map(Number);
  const data = new Date(ano, mes - 1 + quantidade, 1);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
}

function compactCurrency(value: number) {
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(value / 1000)} mil`;
}

function yAxisTick({ x, y, payload }: { x?: number | string; y?: number | string; payload?: { value?: number | string } }) {
  return (
    <text
      x={typeof x === 'number' ? x : 0}
      y={typeof y === 'number' ? y : 0}
      fill="#78817c"
      fontSize={10}
      textAnchor="end"
      dominantBaseline="central"
    >
      {compactCurrency(Number(payload?.value ?? 0))}
    </text>
  );
}

function transactionIcon(transaction: Transacao) {
  if (transaction.tipo === 'Entrada') return <ArrowDownLeft size={16} aria-hidden="true" />;
  if (transaction.tipo === 'Transferencia') return <ArrowLeftRight size={16} aria-hidden="true" />;
  return <ArrowUpRight size={16} aria-hidden="true" />;
}

function transactionAmount(transaction: Transacao) {
  const prefix = transaction.tipo === 'Entrada' ? '+' : transaction.tipo === 'Saida' ? '−' : '';
  return `${prefix}${formatarValor(transaction.valor)}`;
}

export function Home() {
  const { user } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [periodo, setPeriodo] = useState('');
  const [intervalo, setIntervalo] = useState<IntervaloDashboard>('6m');
  const { dados, isLoading, error } = useDashboard(periodo, intervalo);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.title = 'Visão geral | Lastro';
  }, []);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
    menuTriggerRef.current?.focus();
  }, []);

  const patrimonyVariationPercent = dados?.variacaoPercentualMesAnterior ?? null;
  const budgetPercent = dados?.orcamentoMensal && dados.orcamentoMensal > 0
    ? (dados.despesasMes / dados.orcamentoMensal) * 100
    : 0;
  const categories = dados?.despesasPorCategoria ?? [];
  const demo = user?.ehDemonstracao ?? false;
  const chartData = dados?.evolucaoPatrimonio.map((item) => ({
    ...item,
    mes: shortMonth(item.data),
  })) ?? [];
  const chartMinimum = chartData.length > 0
    ? Math.floor(Math.min(...chartData.map((item) => item.valor)) / 10000) * 10000
    : 0;
  const chartMaximum = chartData.length > 0
    ? Math.ceil(Math.max(...chartData.map((item) => item.valor)) / 10000) * 10000
    : 10000;
  const chartDomain: [number, number] = chartMinimum === chartMaximum
    ? [Math.max(0, chartMinimum - 10000), chartMaximum + 10000]
    : [chartMinimum, chartMaximum];
  const patrimonioVariacao = dados?.variacaoPatrimonio ?? 0;
  const patrimonioDirecao = patrimonioVariacao > 0 ? 'crescendo' : patrimonioVariacao < 0 ? 'reduzindo' : 'estável';
  const patrimonioTitulo = patrimonioDirecao === 'crescendo'
    ? 'Seu patrimônio está crescendo'
    : patrimonioDirecao === 'reduzindo'
      ? 'Seu patrimônio está reduzindo'
      : 'Seu patrimônio está estável';
  const totalCategorias = categories.reduce((total, categoria) => total + categoria.valor, 0);
  const patrimonioCor = patrimonioVariacao < 0 ? '#b74a4a' : '#14835e';
  const patrimonioPreenchimento = patrimonioVariacao < 0 ? '#f4dddd' : '#dff2e7';

  return (
    <div className="lastro-dashboard">
      <Sidebar isMobileOpen={isSidebarOpen} onMobileClose={closeSidebar} />

      <main className="dashboard-main" id="inicio">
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
            <span className="dashboard-breadcrumb__current">Visão geral</span>
          </div>

          <div className="dashboard-account-status">
            <span className="dashboard-demo-badge">
              <img src={indicatorIcon} alt="" />
              {demo ? 'Ambiente demonstrativo' : 'Sessão ativa'}
            </span>
            <span className="dashboard-current-date">{currentDate}</span>
            <button className="dashboard-notifications" type="button" aria-label="Notificações indisponíveis" disabled>
              <img src={bellIcon} alt="" />
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="dashboard-welcome" id="visao-geral" aria-labelledby="dashboard-title">
            <div className="dashboard-welcome__copy">
              <p className="dashboard-eyebrow">SEU DINHEIRO, COM DIREÇÃO</p>
              <h1 id="dashboard-title">Bom dia, {firstName(user?.nome)}.</h1>
              <p className="dashboard-description">
                Seu presente organizado. Seu futuro no caminho certo.
              </p>
            </div>
            <div className="dashboard-period-picker" aria-label="Selecionar período">
              <span className="dashboard-period-label">Período</span>
              <button
                type="button"
                aria-label="Mês anterior"
                onClick={() => setPeriodo(moverMes(periodo || dados?.periodo || '', -1))}
              >
                ‹
              </button>
              <label className="dashboard-month">
                <CalendarDays size={16} aria-hidden="true" />
                <span>{monthName(periodo || dados?.periodo)}</span>
                <span className="visually-hidden">Mês do resumo</span>
                <input
                  type="month"
                  aria-label="Mês do resumo financeiro"
                  value={periodo || dados?.periodo || ''}
                  max={new Date().toISOString().slice(0, 7)}
                  onChange={(event) => setPeriodo(event.target.value)}
                />
              </label>
              <button
                type="button"
                aria-label="Próximo mês"
                disabled={(periodo || dados?.periodo || '') >= new Date().toISOString().slice(0, 7)}
                onClick={() => setPeriodo(moverMes(periodo || dados?.periodo || '', 1))}
              >
                ›
              </button>
            </div>
          </section>

          <section className="dashboard-summary" aria-label="Resumo financeiro">
            <article className="summary-card summary-card--featured">
              <div className="summary-card__label">
                <span>Patrimônio total</span>
                <Wallet size={16} aria-hidden="true" />
              </div>
              <p className="summary-card__value">
                {isLoading ? '…' : error ? '—' : formatarValor(dados?.patrimonioTotal ?? 0)}
              </p>
              <p className="summary-card__context">
                {patrimonyVariationPercent === null
                  ? 'Saldo em contas + investimentos'
                  : `↗ ${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(patrimonyVariationPercent)}% em relação ao mês anterior`}
              </p>
            </article>

            <article className="summary-card">
              <div className="summary-card__label">
                <span>Saldo em contas</span>
                <Landmark size={15} aria-hidden="true" />
              </div>
              <p className="summary-card__value">
                {isLoading ? '…' : error ? '—' : formatarValor(dados?.saldoEmContas ?? 0)}
              </p>
              <p className="summary-card__context">
                Disponível em {dados?.quantidadeContas ?? 0} contas
              </p>
            </article>

            <article className="summary-card">
              <div className="summary-card__label">
                <span>Receitas do mês</span>
                <ArrowDownLeft size={16} aria-hidden="true" />
              </div>
              <p className="summary-card__value">
                {isLoading ? '…' : error ? '—' : formatarValor(dados?.receitasMes ?? 0)}
              </p>
              <p className="summary-card__context">
                {demo ? 'Salário' : 'Entradas realizadas no mês'}
              </p>
            </article>

            <article className="summary-card">
              <div className="summary-card__label">
                <span>Despesas do mês</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </div>
              <p className="summary-card__value summary-card__value--expense">
                {isLoading ? '…' : error ? '—' : formatarValor(dados?.despesasMes ?? 0)}
              </p>
              <p className={`summary-card__context${(dados?.variacaoOrcamento ?? 0) >= 0 ? ' summary-card__context--positive' : ''}`}>
                {dados?.orcamentoMensal == null
                  ? 'Sem orçamento mensal cadastrado'
                  : `${formatarValor(Math.abs(dados.variacaoOrcamento ?? 0))} ${(dados.variacaoOrcamento ?? 0) >= 0 ? 'abaixo' : 'acima'} do orçamento`}
              </p>
            </article>
          </section>

          <section className="dashboard-panels dashboard-panels--analysis" aria-label="Análise financeira">
            <article className="dashboard-panel patrimony-panel" id="historico-financeiro">
              <div className="panel-heading">
                <div>
                  <h2>
                    {patrimonioTitulo}
                    <ChartHelp
                      title="Saldo em conta e patrimônio"
                      description="Mostra a evolução do patrimônio somando saldos em contas e investimentos no período escolhido. Compare o primeiro e o último ponto para identificar crescimento, estabilidade ou redução."
                    />
                  </h2>
                  <p>Saldo em contas + investimentos</p>
                </div>
                <div className="range-switch" role="group" aria-label="Período do gráfico">
                  {([
                    ['6m', '6 meses'],
                    ['1y', '1 ano'],
                    ['all', 'Tudo'],
                  ] as const).map(([range, label]) => (
                    <button
                      key={range}
                      className={intervalo === range ? 'range-switch__option is-active' : 'range-switch__option'}
                      type="button"
                      aria-pressed={intervalo === range}
                      onClick={() => setIntervalo(range)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="patrimony-summary">
                <span>{isLoading ? '…' : error ? '—' : formatarValor(dados?.patrimonioTotal ?? 0)}</span>
                {dados?.variacaoPatrimonio != null && (
                  <span className={`patrimony-summary__badge${patrimonioVariacao < 0 ? ' is-negative' : ''}`}>
                    {patrimonioVariacao >= 0 ? '↗ +' : '↘ −'} {formatarValor(Math.abs(dados.variacaoPatrimonio))} no período
                  </span>
                )}
              </div>

              {error ? (
                <div className="dashboard-empty-state dashboard-empty-state--chart" role="alert">
                  {error}
                </div>
              ) : isLoading ? (
                <div className="dashboard-empty-state dashboard-empty-state--chart" role="status">
                  Carregando evolução do patrimônio…
                </div>
              ) : (dados?.evolucaoPatrimonio.length ?? 0) < 2 ? (
                <div className="dashboard-empty-state dashboard-empty-state--chart">
                  Ainda não há histórico patrimonial suficiente para exibir o gráfico.
                </div>
              ) : (
                <div className="patrimony-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={chartData}
                      margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
                      accessibilityLayer
                    >
                      <CartesianGrid vertical={false} stroke="#e8ede8" />
                      <XAxis
                        dataKey="mes"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#78817c', fontSize: 10 }}
                        dy={8}
                      />
                      <YAxis
                        domain={chartDomain}
                        tickCount={5}
                        axisLine={false}
                        tickLine={false}
                        tick={yAxisTick}
                        tickMargin={4}
                        width={58}
                      />
                      <Tooltip
                        formatter={(value) => [formatarValor(Number(value)), 'Patrimônio']}
                        labelFormatter={(_, payload) => payload[0]?.payload?.data
                          ? new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
                            .format(new Date(`${payload[0].payload.data.slice(0, 10)}T12:00:00`))
                          : ''}
                        contentStyle={{ border: '1px solid #e3e8e2', borderRadius: 9, fontSize: 11 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="valor"
                        stroke={patrimonioCor}
                        strokeWidth={2.5}
                        fill={patrimonioPreenchimento}
                        fillOpacity={0.75}
                        dot={{ r: 3, fill: '#fff', stroke: patrimonioCor, strokeWidth: 2 }}
                        activeDot={{ r: 5, fill: patrimonioCor, stroke: '#fff', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>

            <article className="dashboard-panel expenses-panel">
              <div className="panel-heading">
                <div>
                  <h2>
                    Como suas despesas estão distribuídas
                    <ChartHelp
                      title="Distribuição das despesas"
                      description="Mostra como o total gasto no mês foi dividido entre categorias. O valor ao lado de cada categoria indica quanto foi gasto, e o percentual mostra sua participação no total."
                    />
                  </h2>
                  <p>Despesas por categoria · {monthName(dados?.periodo)}</p>
                </div>
              </div>

              {isLoading ? (
                <div className="dashboard-empty-state dashboard-empty-state--expenses" role="status">
                  Carregando despesas…
                </div>
              ) : categories.length === 0 ? (
                <div className="dashboard-empty-state dashboard-empty-state--expenses">
                  Não há despesas realizadas para este mês.
                </div>
              ) : (
                <div className="expenses-breakdown">
                  <div className="expenses-donut">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categories}
                          dataKey="valor"
                          nameKey="categoria"
                          innerRadius="68%"
                          outerRadius="100%"
                          paddingAngle={2}
                          stroke="none"
                        >
                          {categories.map((category, index) => (
                            <Cell key={category.categoria} fill={categoryColors[index % categoryColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value) => [formatarValor(Number(value)), 'Despesas']}
                          contentStyle={{ border: '1px solid #e3e8e2', borderRadius: 9, fontSize: 11 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="expenses-donut__center">
                      <span>TOTAL DO MÊS</span>
                      <strong>{isLoading ? '…' : formatarValor(dados?.despesasMes ?? 0)}</strong>
                    </div>
                  </div>
                  <ul className="expenses-legend">
                    {categories.map((category, index) => (
                      <li key={category.categoria}>
                        <i style={{ backgroundColor: categoryColors[index % categoryColors.length] }} aria-hidden="true" />
                        <span>{category.categoria}</span>
                        <strong>
                          {formatarValor(category.valor)}
                          <small>{totalCategorias > 0 ? `${((category.valor / totalCategorias) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% do total` : '0% do total'}</small>
                        </strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="budget-progress">
                <div className="budget-progress__label">
                  <span>
                    {dados?.orcamentoMensal == null
                      ? 'Orçamento mensal'
                      : `Orçamento de ${formatarValor(dados.orcamentoMensal)}`}
                  </span>
                  <strong>{dados?.orcamentoMensal == null ? '—' : `${Math.round(budgetPercent)}%`}</strong>
                </div>
                <div className="progress-track" role="progressbar" aria-label="Orçamento mensal utilizado" aria-valuenow={Math.round(Math.min(budgetPercent, 100))} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{ width: `${Math.min(budgetPercent, 100)}%` }} />
                </div>
                <p>
                  {dados?.variacaoOrcamento == null
                    ? 'Cadastre um orçamento para acompanhar seu limite.'
                    : dados.variacaoOrcamento >= 0
                      ? `Você está ${formatarValor(dados.variacaoOrcamento)} abaixo do seu limite.`
                      : `Você ultrapassou o limite em ${formatarValor(Math.abs(dados.variacaoOrcamento))}.`}
                </p>
              </div>
            </article>
          </section>

          <section className="dashboard-panels dashboard-panels--activity" aria-label="Movimentações e metas">
            <article className="dashboard-panel transactions-panel" id="transacoes">
              <div className="panel-heading">
                <div>
                  <h2>Últimas transações</h2>
                  <p>Tudo em dia, sem perder os detalhes.</p>
                </div>
                <Link className="panel-link" to="/transacoes">Ver todas <ChevronRight size={13} aria-hidden="true" /></Link>
              </div>

              {error ? (
                <div className="dashboard-empty-state" role="alert">{error}</div>
              ) : isLoading ? (
                <div className="dashboard-empty-state" role="status">Carregando suas transações…</div>
              ) : (dados?.ultimasTransacoes.length ?? 0) === 0 ? (
                <div className="dashboard-empty-state">Nenhuma transação registrada neste mês.</div>
              ) : (
                <ul className="transaction-list">
                  {dados?.ultimasTransacoes.map((transaction) => {
                    const income = transaction.tipo === 'Entrada';
                    return (
                      <li className="transaction-item" key={transaction.id}>
                        <span className={`transaction-item__icon${income ? ' is-income' : ''}${transaction.tipo === 'Transferencia' ? ' is-transfer' : ''}`}>
                          {transactionIcon(transaction)}
                        </span>
                        <span className="transaction-item__description">
                          <span>{transaction.descricao}</span>
                          <span>{transaction.categoria}</span>
                        </span>
                        <time dateTime={transaction.data}>{new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' })
                          .format(new Date(`${transaction.data.slice(0, 10)}T12:00:00`)).replace('.', '')}</time>
                        <strong className={income ? 'is-income' : transaction.tipo === 'Transferencia' ? 'is-transfer' : ''}>
                          {transactionAmount(transaction)}
                        </strong>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>

            <article className="dashboard-panel goals-panel" id="investimentos">
              <div className="panel-heading">
                <div><h2>Planos que ganham forma</h2></div>
                <Link className="panel-action" to="/investimentos" aria-label="Ver investimentos">
                  <ExternalLink size={16} aria-hidden="true" />
                </Link>
              </div>

              {isLoading ? (
                <div className="dashboard-empty-state" role="status">Carregando suas metas…</div>
              ) : (dados?.metas.length ?? 0) === 0 ? (
                <div className="dashboard-empty-state">Nenhuma meta cadastrada.</div>
              ) : (
                <div className="goal-list">
                  {dados?.metas.map((goal) => {
                    const percent = goal.valorAlvo > 0
                      ? Math.min(Math.round(goal.valorAtual / goal.valorAlvo * 100), 100)
                      : 0;
                    return (
                      <div className="goal-item" key={goal.id}>
                        <div className="goal-item__heading">
                          <span className="goal-item__icon" aria-hidden="true">
                            {goal.icone === 'plane'
                              ? <Plane size={16} />
                              : <ShieldCheck size={16} />}
                          </span>
                          <span className="goal-item__title">{goal.nome}</span>
                          <span className="goal-item__percentage">{percent}%</span>
                        </div>
                        <div className="progress-track goal-item__progress" role="progressbar" aria-label={`Progresso: ${goal.nome}`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                          <span style={{ width: `${percent}%` }} />
                        </div>
                        <div className="goal-item__amounts">
                          <strong>{formatarValor(goal.valorAtual)}</strong>
                          <span>de {formatarValor(goal.valorAlvo)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <p className="goals-note">Metas vinculadas ao seu saldo e investimentos.</p>
            </article>
          </section>

          <aside className="monthly-insight">
            <Sparkles size={18} aria-hidden="true" />
            <p>
              {dados?.percentualPoupado == null
                ? 'Registre receitas e despesas para acompanhar sua evolução financeira.'
                : `Um bom mês para o seu futuro: você poupou ${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(dados.percentualPoupado)}% da sua renda e investiu ${formatarValor(dados.valorInvestidoNoPeriodo)}.`}
            </p>
            <Link to="/historico">Ver evolução <ChevronRight size={13} aria-hidden="true" /></Link>
          </aside>

          <footer className="dashboard-footer">
            <p>Lastro © {today.getFullYear()} · {demo ? 'Dados fictícios para demonstração.' : 'Seus dados ficam protegidos.'}</p>
            <p>
              <LockKeyhole size={12} aria-hidden="true" />
              Sua privacidade em primeiro lugar
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default Home;
