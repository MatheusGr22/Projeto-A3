import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  ChevronDown,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Landmark,
  LockKeyhole,
  Menu,
  Plane,
  Pencil,
  Plus,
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
import {
  adicionarValorMeta,
  criarConta,
  atualizarConta,
  excluirConta,
  listarContas,
  useDashboard,
  type ContaFinanceira,
  type IntervaloDashboard,
} from '../../services/dashboard';
import { criarTransacao, type TransacaoInput } from '../../services/transacoes';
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
  if (/^\d{4}-\d{2}-\d{2}$/.test(periodo)) {
    const [year, month, day] = periodo.split('-').map(Number);
    const formatted = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
      .format(new Date(year, month - 1, day));
    return formatted;
  }
  const [year, month] = periodo.split('-').map(Number);
  const formatted = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
    .format(new Date(year, month - 1, 1));
  return formatted.charAt(0).toLocaleUpperCase('pt-BR') + formatted.slice(1);
}

function moverMes(periodo: string, quantidade: number) {
  const base = periodo || new Date().toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(base)) {
    const [ano, mes, dia] = base.split('-').map(Number);
    const data = new Date(ano, mes - 1 + quantidade, dia);
    return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  }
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
  if (transaction.tipo === 'Entrada') return <ArrowUpRight size={16} aria-hidden="true" />;
  if (transaction.tipo === 'Transferencia') return <ArrowLeftRight size={16} aria-hidden="true" />;
  return <ArrowDownLeft size={16} aria-hidden="true" />;
}

function transactionAmount(transaction: Transacao) {
  const prefix = transaction.tipo === 'Entrada' ? '+' : transaction.tipo === 'Saida' ? '−' : '';
  return `${prefix}${formatarValor(transaction.valor)}`;
}

const privacyMask = 'R$ •••••';

function useCountUp(target: number, enabled: boolean, duration = 900) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setValue(0);
      return undefined;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return undefined;
    }

    let frame = 0;
    let startTime: number | null = null;
    setValue(0);

    const animate = (time: number) => {
      startTime ??= time;
      const elapsed = Math.min((time - startTime) / duration, 1);
      const progress = 1 - Math.pow(1 - elapsed, 3);
      setValue(target * progress);

      if (elapsed < 1) {
        frame = window.requestAnimationFrame(animate);
      }
    };

    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [duration, enabled, target]);

  return value;
}

export function Home() {
  const { user } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [valuesHidden, setValuesHidden] = useState(() => {
    try {
      return window.localStorage.getItem('lastro:hide-values') === 'true';
    } catch {
      return false;
    }
  });
  const [periodo, setPeriodo] = useState('');
  const [intervalo, setIntervalo] = useState<IntervaloDashboard>('6m');
  const [contaSelecionada, setContaSelecionada] = useState('');
  const [menuContaAberto, setMenuContaAberto] = useState(false);
  const [contas, setContas] = useState<ContaFinanceira[]>([]);
  const [modalContaAberto, setModalContaAberto] = useState(false);
  const [contaEditando, setContaEditando] = useState<ContaFinanceira | null>(null);
  const [confirmarExclusaoConta, setConfirmarExclusaoConta] = useState<ContaFinanceira | null>(null);
  const [drawerNotificacoesAberto, setDrawerNotificacoesAberto] = useState(false);
  const [novaConta, setNovaConta] = useState({
    nome: '',
    saldoInicial: 0,
    icone: 'wallet',
    cor: '#14835e',
    descricao: '',
  });
  const [salvandoConta, setSalvandoConta] = useState(false);
  const { dados, isLoading, error, reload } = useDashboard(periodo, intervalo, contaSelecionada);
  const [metaEmEdicao, setMetaEmEdicao] = useState<number | null>(null);
  const [valorMeta, setValorMeta] = useState('');
  const [salvandoMeta, setSalvandoMeta] = useState(false);
  const [modalTransacaoAberto, setModalTransacaoAberto] = useState(false);
  const [menuTipoTransacaoAberto, setMenuTipoTransacaoAberto] = useState(false);
  const [menuStatusTransacaoAberto, setMenuStatusTransacaoAberto] = useState(false);
  const [menuCategoriaTransacaoAberto, setMenuCategoriaTransacaoAberto] = useState(false);
  const [menuContaTransacaoAberto, setMenuContaTransacaoAberto] = useState(false);
  const [salvandoTransacao, setSalvandoTransacao] = useState(false);
  const [formTransacao, setFormTransacao] = useState<TransacaoInput>({
    descricao: '',
    detalhe: '',
    valor: 0,
    tipo: 'Saida',
    categoria: '',
    conta: '',
    status: 'Pago',
    data: new Date().toISOString().slice(0, 10),
  });
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const expenseCenterRef = useRef<HTMLDivElement>(null);
  const expenseValueRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.title = 'Visão geral | Lastro';
  }, []);

  useEffect(() => {
    let active = true;
    listarContas()
      .then((items) => {
        if (active) setContas(items);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
    menuTriggerRef.current?.focus();
  }, []);

  const toggleValuesVisibility = useCallback(() => {
    setValuesHidden((hidden) => {
      const next = !hidden;
      try {
        window.localStorage.setItem('lastro:hide-values', String(next));
      } catch {
        // Privacy preference remains available for the current session.
      }
      return next;
    });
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
  const evolucaoVariacao = chartData.length >= 2
    ? chartData[chartData.length - 1].valor - chartData[0].valor
    : null;
  const patrimonioVariacao = evolucaoVariacao ?? dados?.variacaoPatrimonio ?? 0;
  const patrimonioDirecao = patrimonioVariacao > 0 ? 'crescendo' : patrimonioVariacao < 0 ? 'reduzindo' : 'estável';
  const patrimonioTitulo = patrimonioDirecao === 'crescendo'
    ? 'Seu patrimônio está crescendo'
    : patrimonioDirecao === 'reduzindo'
      ? 'Seu patrimônio está reduzindo'
      : 'Seu patrimônio está estável';
  const totalCategorias = categories.reduce((total, categoria) => total + categoria.valor, 0);
  const patrimonioCor = patrimonioVariacao < 0 ? '#b74a4a' : '#14835e';
  const patrimonioPreenchimento = patrimonioVariacao < 0 ? '#f4dddd' : '#dff2e7';
  const patrimonioAnimated = useCountUp(dados?.patrimonioTotal ?? 0, !isLoading && !error);
  const saldoAnimated = useCountUp(dados?.saldoEmContas ?? 0, !isLoading && !error);
  const receitasAnimated = useCountUp(dados?.receitasMes ?? 0, !isLoading && !error);
  const despesasAnimated = useCountUp(dados?.despesasMes ?? 0, !isLoading && !error);
  const expensesValue = isLoading ? '…' : formatarValor(despesasAnimated);
  const transactionCount = dados?.ultimasTransacoes.length ?? 0;
  const transactionCountClass = transactionCount === 1
    ? ' transactions-panel--one'
    : transactionCount === 2
      ? ' transactions-panel--two'
      : transactionCount === 3
        ? ' transactions-panel--three'
        : '';

  useLayoutEffect(() => {
    const center = expenseCenterRef.current;
    const value = expenseValueRef.current;
    if (!center || !value) return undefined;

    const fitValue = () => {
      let fontSize = 16;
      value.style.fontSize = `${fontSize}px`;

      while (fontSize > 7 && value.scrollWidth > center.clientWidth) {
        fontSize -= 0.5;
        value.style.fontSize = `${fontSize}px`;
      }
    };

    fitValue();
    const resizeObserver = new ResizeObserver(fitValue);
    resizeObserver.observe(center);

    return () => resizeObserver.disconnect();
  }, [expensesValue]);

  async function adicionarMeta() {
    if (metaEmEdicao === null) return;
    const valor = Number(valorMeta.replace(',', '.'));
    if (!Number.isFinite(valor) || valor <= 0) {
      toast.error('Informe um valor válido maior que zero.');
      return;
    }

    setSalvandoMeta(true);
    try {
      await adicionarValorMeta(metaEmEdicao, valor);
      toast.success('Valor adicionado à meta!');
      setMetaEmEdicao(null);
      setValorMeta('');
      reload();
    } catch {
      toast.error('Não foi possível adicionar valor à meta.');
    } finally {
      setSalvandoMeta(false);
    }
  }

  async function salvarConta(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSalvandoConta(true);
    try {
      const editando = contaEditando;
      const conta = contaEditando
        ? await atualizarConta(contaEditando.id, novaConta)
        : await criarConta(novaConta);
      setContas((itens) => contaEditando
        ? itens.map((item) => item.id === conta.id ? conta : item)
        : [...itens, conta]);
      setContaSelecionada(conta.nome);
      setModalContaAberto(false);
      setContaEditando(null);
      setNovaConta({ nome: '', saldoInicial: 0, icone: 'wallet', cor: '#14835e', descricao: '' });
      reload();
      toast.success(editando ? 'Conta atualizada com sucesso!' : 'Conta criada com sucesso!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível criar a conta.');
    } finally {
      setSalvandoConta(false);
    }
  }

  async function confirmarExclusao() {
    if (!confirmarExclusaoConta) return;
    try {
      await excluirConta(confirmarExclusaoConta.id);
      setContas((itens) => itens.filter((item) => item.id !== confirmarExclusaoConta.id));
      if (contaSelecionada === confirmarExclusaoConta.nome) setContaSelecionada('');
      setConfirmarExclusaoConta(null);
      setModalContaAberto(false);
      setContaEditando(null);
      reload();
      toast.success('Conta excluída com sucesso!');
    } catch {
      toast.error('Não foi possível excluir a conta.');
    }
  }

  function abrirNovaTransacao() {
    setFormTransacao({
      descricao: '',
      detalhe: '',
      valor: 0,
      tipo: 'Saida',
      categoria: '',
      conta: contaSelecionada,
      status: 'Pago',
      data: new Date().toISOString().slice(0, 10),
    });
    setModalTransacaoAberto(true);
  }

  async function salvarNovaTransacao(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formTransacao.descricao.trim() || formTransacao.valor <= 0 || !formTransacao.categoria.trim() || !formTransacao.conta.trim()) {
      toast.error('Preencha descrição, valor, categoria e conta.');
      return;
    }
    setSalvandoTransacao(true);
    try {
      await criarTransacao(formTransacao);
      toast.success('Transação cadastrada com sucesso!');
      setModalTransacaoAberto(false);
      reload();
    } catch {
      toast.error('Não foi possível cadastrar a transação.');
    } finally {
      setSalvandoTransacao(false);
    }
  }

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
            <button
              className="dashboard-privacy-toggle"
              type="button"
              aria-label={valuesHidden ? 'Mostrar valores financeiros' : 'Ocultar valores financeiros'}
              aria-pressed={valuesHidden}
              onClick={toggleValuesVisibility}
            >
              {valuesHidden ? (
                <EyeOff size={18} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Eye size={18} strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
            <button
              className="dashboard-notifications"
              type="button"
              aria-label="Abrir notificações"
              aria-expanded={drawerNotificacoesAberto}
              onClick={() => setDrawerNotificacoesAberto(true)}
            >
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
            <div className="dashboard-welcome__actions">
              <button className="dashboard-new-transaction" type="button" onClick={abrirNovaTransacao}>
                <Plus size={16} aria-hidden="true" />
                Nova transação
              </button>
              <div className="dashboard-account-picker">
                <div className="dashboard-account-picker__control">
                  {contaSelecionada ? (() => {
                    const conta = (dados?.contas ?? contas).find((item) => item.nome === contaSelecionada);
                    return conta ? (
                      <span
                        className="account-avatar"
                        style={{
                          backgroundColor: `${conta.cor || '#14835e'}1A`,
                          color: conta.cor || '#14835e',
                        }}
                        aria-hidden="true"
                      >
                        {conta.nome.trim().charAt(0).toLocaleUpperCase('pt-BR')}
                      </span>
                    ) : null;
                  })() : (
                    <Landmark size={15} aria-hidden="true" />
                  )}
                  <button
                    className="dashboard-account-picker__trigger"
                    type="button"
                    aria-expanded={menuContaAberto}
                    onClick={() => setMenuContaAberto((aberto) => !aberto)}
                  >
                    <span>{contaSelecionada || 'Todas as contas'}</span>
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                  {menuContaAberto && (
                    <div className="dashboard-account-picker__menu" role="listbox" aria-label="Filtrar por conta">
                      <button
                        type="button"
                        role="option"
                        aria-selected={!contaSelecionada}
                        className={!contaSelecionada ? 'is-active' : ''}
                        onClick={() => {
                          setContaSelecionada('');
                          setMenuContaAberto(false);
                        }}
                      >
                        <Landmark size={16} aria-hidden="true" />
                        <span>Todas as contas</span>
                        {!contaSelecionada && <Check size={14} aria-hidden="true" />}
                      </button>
                      {(dados?.contas ?? contas).map((conta) => (
                        <div
                          key={conta.id}
                          role="option"
                          aria-selected={contaSelecionada === conta.nome}
                          className={`dashboard-account-picker__item${contaSelecionada === conta.nome ? ' is-active' : ''}`}
                        >
                          <button
                            type="button"
                            className="dashboard-account-picker__select"
                            onClick={() => {
                              setContaSelecionada(conta.nome);
                              setMenuContaAberto(false);
                            }}
                          >
                          <span
                            className="account-avatar"
                            style={{
                              backgroundColor: `${conta.cor || '#14835e'}1A`,
                              color: conta.cor || '#14835e',
                            }}
                            aria-hidden="true"
                          >
                            {conta.nome.trim().charAt(0).toLocaleUpperCase('pt-BR')}
                          </span>
                          <span>{conta.nome}</span>
                          {contaSelecionada === conta.nome && <Check size={14} aria-hidden="true" />}
                          </button>
                          <button
                            type="button"
                            className="dashboard-account-picker__manage"
                            aria-label={`Editar conta ${conta.nome}`}
                            title={`Editar ${conta.nome}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setMenuContaAberto(false);
                              setContaEditando(conta);
                              setNovaConta({
                                nome: conta.nome,
                                saldoInicial: conta.saldoBase,
                                icone: conta.icone,
                                cor: conta.cor,
                                descricao: conta.descricao,
                              });
                              setModalContaAberto(true);
                            }}
                          >
                            <Pencil size={13} aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="dashboard-account-picker__add"
                        role="option"
                        onClick={() => {
                          setMenuContaAberto(false);
                          setModalContaAberto(true);
                        }}
                      >
                        <Plus size={15} aria-hidden="true" />
                        <span>Adicionar conta</span>
                      </button>
                    </div>
                  )}
                </div>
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
                    type="date"
                    lang="pt-BR"
                    aria-label="Data do resumo financeiro"
                    value={periodo || (dados?.periodo ? `${dados.periodo}-01` : '')}
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={(event) => setPeriodo(event.target.value)}
                  />
                </label>
                <button
                  type="button"
                  aria-label="Próximo mês"
                  disabled={(periodo || dados?.periodo || '') >= new Date().toISOString().slice(0, 10)}
                  onClick={() => setPeriodo(moverMes(periodo || dados?.periodo || '', 1))}
                >
                  ›
                </button>
              </div>
            </div>
          </section>

          <section className="dashboard-summary" aria-label="Resumo financeiro">
            <article className="summary-card summary-card--featured">
              <div className="summary-card__label">
                <span>Patrimônio total</span>
                <Wallet size={16} aria-hidden="true" />
              </div>
              <p className="summary-card__value">
                {isLoading ? '…' : error ? '—' : valuesHidden ? privacyMask : formatarValor(patrimonioAnimated)}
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
                {isLoading ? '…' : error ? '—' : valuesHidden ? privacyMask : formatarValor(saldoAnimated)}
              </p>
              <p className="summary-card__context">
                Disponível em {dados?.quantidadeContas ?? 0} contas
              </p>
            </article>

            <article className="summary-card">
              <div className="summary-card__label">
                <span>Receitas do mês</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </div>
              <p className="summary-card__value">
                {isLoading ? '…' : error ? '—' : valuesHidden ? privacyMask : formatarValor(receitasAnimated)}
              </p>
              {!isLoading && !error && (dados?.receitasMes ?? 0) === 0 ? (
                <div className="summary-card__empty">
                  <span>Nenhuma receita ainda.</span>
                  <Link to="/transacoes?nova=1&tipo=Entrada">Registrar entrada</Link>
                </div>
              ) : (
                <p className="summary-card__context">
                  {demo ? 'Salário' : 'Entradas realizadas no mês'}
                </p>
              )}
            </article>

            <article className="summary-card">
              <div className="summary-card__label">
                <span>Despesas do mês</span>
                <ArrowDownLeft size={16} aria-hidden="true" />
              </div>
              <p className="summary-card__value summary-card__value--expense">
                {isLoading ? '…' : error ? '—' : valuesHidden ? privacyMask : formatarValor(despesasAnimated)}
              </p>
              <p className={`summary-card__context${(dados?.variacaoOrcamento ?? 0) >= 0 ? ' summary-card__context--positive' : ''}`}>
                {dados?.orcamentoMensal == null
                  ? 'Sem orçamento mensal cadastrado'
                  : valuesHidden
                    ? 'Valor do orçamento oculto'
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
                <span>{isLoading ? '…' : error ? '—' : valuesHidden ? privacyMask : formatarValor(patrimonioAnimated)}</span>
                {chartData.length >= 2 && (
                  <span className={`patrimony-summary__badge${patrimonioVariacao < 0 ? ' is-negative' : ''}`}>
                    {valuesHidden ? 'Valor oculto' : `${patrimonioVariacao >= 0 ? '↗ +' : '↘ −'} ${formatarValor(Math.abs(patrimonioVariacao))} no período`}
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
                        formatter={(value) => [valuesHidden ? privacyMask : formatarValor(Number(value)), 'Patrimônio']}
                        labelFormatter={(_, payload) => payload[0]?.payload?.data
                          ? new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
                            .format(new Date(`${payload[0].payload.data.slice(0, 10)}T12:00:00`))
                          : ''}
                        contentStyle={{ border: '1px solid #e3e8e2', borderRadius: 9, fontSize: 11 }}
                        cursor={{
                          stroke: '#147d5a',
                          strokeWidth: 1,
                          strokeDasharray: '4 4',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="valor"
                        stroke={patrimonioCor}
                        strokeWidth={2.5}
                        fill={patrimonioPreenchimento}
                        fillOpacity={0.75}
                        isAnimationActive
                        animationDuration={900}
                        animationEasing="ease-out"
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
                    Como suas despesas estão{' '}
                    <span className="expenses-panel__title-tail">
                      distribuídas
                      <ChartHelp
                        title="Distribuição das despesas"
                        description="Mostra como o total gasto no mês foi dividido entre categorias. O valor ao lado de cada categoria indica quanto foi gasto, e o percentual mostra sua participação no total."
                      />
                    </span>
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
                          innerRadius="74%"
                          outerRadius="100%"
                          paddingAngle={2}
                          stroke="none"
                        >
                          {categories.map((category, index) => (
                            <Cell key={category.categoria} fill={categoryColors[index % categoryColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value) => [valuesHidden ? privacyMask : formatarValor(Number(value)), 'Despesas']}
                          contentStyle={{ border: '1px solid #e3e8e2', borderRadius: 9, fontSize: 11 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div
                      ref={expenseCenterRef}
                      className="expenses-donut__center"
                      aria-label={valuesHidden ? 'Total do mês oculto' : `Total do mês: ${expensesValue}`}
                    >
                      <span>TOTAL DO MÊS</span>
                      <strong ref={expenseValueRef}>{valuesHidden ? privacyMask : expensesValue}</strong>
                    </div>
                  </div>
                  <ul className="expenses-legend">
                    {categories.map((category, index) => (
                      <li key={category.categoria}>
                        <i style={{ backgroundColor: categoryColors[index % categoryColors.length] }} aria-hidden="true" />
                        <span>{category.categoria}</span>
                        <strong>
                          {valuesHidden ? privacyMask : formatarValor(category.valor)}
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
                      : `Orçamento de ${valuesHidden ? privacyMask : formatarValor(dados.orcamentoMensal)}`}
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
                      ? `Você está ${valuesHidden ? privacyMask : formatarValor(dados.variacaoOrcamento)} abaixo do seu limite.`
                      : `Você ultrapassou o limite em ${valuesHidden ? privacyMask : formatarValor(Math.abs(dados.variacaoOrcamento))}.`}
                </p>
              </div>
            </article>
          </section>

          <section className="dashboard-panels dashboard-panels--activity" aria-label="Movimentações e metas">
            <article
              className={`dashboard-panel transactions-panel${transactionCount === 0 && !isLoading && !error ? ' transactions-panel--empty' : transactionCountClass}`}
              id="transacoes"
            >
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
                <div className="dashboard-empty-state dashboard-empty-state--transactions">
                  <span className="dashboard-empty-state__icon" aria-hidden="true">
                    <ArrowLeftRight size={22} />
                  </span>
                  <strong>Nenhuma movimentação por aqui</strong>
                  <p>Registre sua primeira entrada ou despesa deste mês.</p>
                  <Link className="dashboard-empty-state__action" to="/transacoes?nova=1">
                    <Plus size={14} aria-hidden="true" />
                    Nova transação
                  </Link>
                </div>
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
                          {valuesHidden ? privacyMask : transactionAmount(transaction)}
                        </strong>
                      </li>
                    );
                  })}
                </ul>
              )}
              {!isLoading && !error && transactionCount > 0 && (
                <div className="transactions-panel__summary">
                  <span>
                    {transactionCount === 1 ? '1 movimentação' : `${transactionCount} movimentações`}
                    <b aria-hidden="true">·</b>
                    {valuesHidden
                      ? privacyMask
                      : formatarValor(dados?.despesasMes ?? 0)}
                    {' em saídas'}
                  </span>
                  <Link to="/transacoes?nova=1">
                    <Plus size={12} aria-hidden="true" />
                    Registrar transação
                  </Link>
                </div>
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
                          <strong>{valuesHidden ? privacyMask : formatarValor(goal.valorAtual)}</strong>
                          <span>de {valuesHidden ? privacyMask : formatarValor(goal.valorAlvo)}</span>
                        </div>
                        {metaEmEdicao === goal.id ? (
                          <form
                            className="goal-item__action"
                            onSubmit={(event) => {
                              event.preventDefault();
                              void adicionarMeta();
                            }}
                          >
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={valorMeta}
                              onChange={(event) => setValorMeta(event.target.value)}
                              placeholder="Valor"
                              aria-label={`Adicionar valor à meta ${goal.nome}`}
                              autoFocus
                            />
                            <button type="submit" disabled={salvandoMeta}>Adicionar</button>
                            <button
                              type="button"
                              onClick={() => {
                                setMetaEmEdicao(null);
                                setValorMeta('');
                              }}
                              disabled={salvandoMeta}
                              aria-label="Cancelar"
                            >
                              ×
                            </button>
                          </form>
                        ) : (
                          <button
                            className="goal-item__add"
                            type="button"
                            onClick={() => {
                              setMetaEmEdicao(goal.id);
                              setValorMeta('');
                            }}
                          >
                            <Plus size={12} aria-hidden="true" />
                            adicionar valor
                          </button>
                        )}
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
                : `Um bom mês para o seu futuro: você poupou ${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(dados.percentualPoupado)}% da sua renda e investiu ${valuesHidden ? privacyMask : formatarValor(dados.valorInvestidoNoPeriodo)}.`}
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

      {modalTransacaoAberto && (
        <div
          className="dashboard-transaction-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !salvandoTransacao) setModalTransacaoAberto(false);
          }}
        >
          <form className="dashboard-transaction-modal" onSubmit={(event) => void salvarNovaTransacao(event)}>
            <header>
              <div>
                <h2>Nova transação</h2>
                <p>Cadastre uma movimentação sem sair da Visão Geral.</p>
              </div>
              <button type="button" aria-label="Fechar" onClick={() => setModalTransacaoAberto(false)}>×</button>
            </header>
            <label>
              Descrição
              <input
                required
                minLength={2}
                maxLength={120}
                value={formTransacao.descricao}
                onChange={(event) => setFormTransacao({ ...formTransacao, descricao: event.target.value })}
                placeholder="Ex.: Pagamento do aluguel"
              />
            </label>
            <div className="dashboard-transaction-modal__grid">
              <label>
                Valor (R$)
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formTransacao.valor || ''}
                  onChange={(event) => setFormTransacao({ ...formTransacao, valor: Number(event.target.value) })}
                />
              </label>
              <label>
                Data
                <input
                  required
                  type="date"
                  lang="pt-BR"
                  value={formTransacao.data}
                  onChange={(event) => setFormTransacao({ ...formTransacao, data: event.target.value })}
                />
              </label>
            </div>
            <div className="dashboard-transaction-modal__grid">
              <div className="dashboard-custom-select">
                <span>Tipo</span>
                <button type="button" className="dashboard-custom-select__trigger" aria-expanded={menuTipoTransacaoAberto} onClick={() => setMenuTipoTransacaoAberto((aberto) => !aberto)}>
                  <span>{formTransacao.tipo === 'Entrada' ? 'Entrada' : formTransacao.tipo === 'Saida' ? 'Saída' : 'Transferência'}</span><ChevronDown size={14} aria-hidden="true" />
                </button>
                {menuTipoTransacaoAberto && (
                  <div className="dashboard-custom-select__menu">
                    {([
                      ['Entrada', 'Entrada'],
                      ['Saida', 'Saída'],
                      ['Transferencia', 'Transferência'],
                    ] as const).map(([value, label]) => (
                      <button key={value} type="button" className={formTransacao.tipo === value ? 'is-active' : ''} onClick={() => {
                        setFormTransacao({ ...formTransacao, tipo: value, categoria: '', status: value === 'Entrada' ? 'Recebido' : value === 'Transferencia' ? 'Transferido' : 'Pago' });
                        setMenuTipoTransacaoAberto(false);
                      }}>
                        <span>{label}</span>{formTransacao.tipo === value && <Check size={14} aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="dashboard-custom-select">
                <span>Status</span>
                <button type="button" className="dashboard-custom-select__trigger" aria-expanded={menuStatusTransacaoAberto} onClick={() => setMenuStatusTransacaoAberto((aberto) => !aberto)}>
                  <span>{formTransacao.status}</span><ChevronDown size={14} aria-hidden="true" />
                </button>
                {menuStatusTransacaoAberto && (
                  <div className="dashboard-custom-select__menu">
                    {(['Pago', 'Recebido', 'Transferido', 'Pendente'] as const).map((status) => (
                      <button key={status} type="button" className={formTransacao.status === status ? 'is-active' : ''} onClick={() => {
                        setFormTransacao({ ...formTransacao, status });
                        setMenuStatusTransacaoAberto(false);
                      }}>
                        <span>{status}</span>{formTransacao.status === status && <Check size={14} aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="dashboard-custom-select">
              <span>Categoria</span>
              <button type="button" className="dashboard-custom-select__trigger" aria-expanded={menuCategoriaTransacaoAberto} onClick={() => setMenuCategoriaTransacaoAberto((aberto) => !aberto)}>
                <span>{formTransacao.categoria || 'Selecione uma categoria'}</span><ChevronDown size={14} aria-hidden="true" />
              </button>
              {menuCategoriaTransacaoAberto && (
                <div className="dashboard-custom-select__menu">
                  {(formTransacao.tipo === 'Entrada'
                    ? ['Salário', 'Renda Extra / Freelance', 'Rendimentos', 'Reembolso / Outros']
                    : ['Moradia', 'Alimentação', 'Transporte', 'Saúde & Bem-estar', 'Lazer & Assinaturas', 'Educação', 'Compras & Pessoais', 'Outros']
                  ).map((categoria) => (
                    <button key={categoria} type="button" className={formTransacao.categoria === categoria ? 'is-active' : ''} onClick={() => {
                      setFormTransacao({ ...formTransacao, categoria });
                      setMenuCategoriaTransacaoAberto(false);
                    }}>
                      <span>{categoria}</span>{formTransacao.categoria === categoria && <Check size={14} aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="dashboard-transaction-modal__account">
              <div className="dashboard-custom-select">
                <span>Conta</span>
                <button type="button" className="dashboard-custom-select__trigger" aria-expanded={menuContaTransacaoAberto} onClick={() => setMenuContaTransacaoAberto((aberto) => !aberto)}>
                  {formTransacao.conta ? (() => {
                    const conta = (dados?.contas ?? contas).find((item) => item.nome === formTransacao.conta);
                    return (
                      <>
                        {conta && <span className="account-avatar" style={{ backgroundColor: `${conta.cor}1A`, color: conta.cor }} aria-hidden="true">{conta.nome.charAt(0).toUpperCase()}</span>}
                        <span>{formTransacao.conta}</span>
                      </>
                    );
                  })() : <span>Selecione uma conta</span>}
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                {menuContaTransacaoAberto && (
                  <div className="dashboard-custom-select__menu">
                    {(dados?.contas ?? contas).map((conta) => (
                      <button key={conta.id} type="button" className={formTransacao.conta === conta.nome ? 'is-active' : ''} onClick={() => {
                        setFormTransacao({ ...formTransacao, conta: conta.nome });
                        setMenuContaTransacaoAberto(false);
                      }}>
                        <span className="account-avatar" style={{ backgroundColor: `${conta.cor}1A`, color: conta.cor }} aria-hidden="true">{conta.nome.charAt(0).toUpperCase()}</span>
                        <span>{conta.nome}</span>
                        {formTransacao.conta === conta.nome && <Check size={14} aria-hidden="true" />}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="dashboard-custom-select__add"
                      onClick={() => {
                        setMenuContaTransacaoAberto(false);
                        setModalContaAberto(true);
                      }}
                    >
                      <Plus size={15} aria-hidden="true" />
                      <span>Adicionar conta</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
            <footer>
              <button type="button" onClick={() => setModalTransacaoAberto(false)}>Cancelar</button>
              <button type="submit" disabled={salvandoTransacao}>
                {salvandoTransacao ? 'Salvando…' : 'Salvar transação'}
              </button>
            </footer>
          </form>
        </div>
      )}

      {drawerNotificacoesAberto && (
        <>
          <button
            className="dashboard-notifications-backdrop"
            type="button"
            aria-label="Fechar notificações"
            onClick={() => setDrawerNotificacoesAberto(false)}
          />
          <aside className="dashboard-notifications-drawer" aria-label="Notificações">
            <header>
              <div>
                <h2>Notificações</h2>
                <p>Atualizações da sua conta</p>
              </div>
              <button type="button" aria-label="Fechar" onClick={() => setDrawerNotificacoesAberto(false)}>×</button>
            </header>
            <div className="dashboard-notifications-empty">
              <span><img src={bellIcon} alt="" /></span>
              <strong>Você não tem notificações</strong>
              <p>Novas atualizações aparecerão por aqui.</p>
            </div>
          </aside>
        </>
      )}

      {confirmarExclusaoConta && (
        <div className="dashboard-confirm-backdrop">
          <div className="dashboard-confirm-modal" role="alertdialog" aria-modal="true">
            <h2>Excluir conta?</h2>
            <p>Excluir <strong>{confirmarExclusaoConta.nome}</strong> não exclui as transações já registradas.</p>
            <footer>
              <button type="button" onClick={() => setConfirmarExclusaoConta(null)}>Cancelar</button>
              <button type="button" className="is-danger" onClick={() => void confirmarExclusao()}>Excluir conta</button>
            </footer>
          </div>
        </div>
      )}

      {modalContaAberto && (
        <div
          className="dashboard-account-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !salvandoConta) setModalContaAberto(false);
          }}
        >
          <form className="dashboard-account-modal" onSubmit={(event) => void salvarConta(event)}>
            <header>
              <div>
                <h2>{contaEditando ? 'Editar conta' : 'Nova conta'}</h2>
                <p>{contaEditando ? 'Atualize os dados desta conta manual.' : 'Cadastre uma conta manual, sem dados bancários sensíveis.'}</p>
              </div>
              <button type="button" aria-label="Fechar" onClick={() => { setModalContaAberto(false); setContaEditando(null); }}>×</button>
            </header>
            <label>
              Apelido da conta
              <input
                required
                minLength={2}
                maxLength={60}
                value={novaConta.nome}
                onChange={(event) => setNovaConta({ ...novaConta, nome: event.target.value })}
                placeholder="Ex.: Nubank"
              />
            </label>
            <label>
              Saldo inicial (R$)
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={novaConta.saldoInicial || ''}
                onChange={(event) => setNovaConta({ ...novaConta, saldoInicial: Number(event.target.value) })}
              />
            </label>
            <label>
              Descrição (opcional)
              <input
                maxLength={180}
                value={novaConta.descricao}
                onChange={(event) => setNovaConta({ ...novaConta, descricao: event.target.value })}
                placeholder="Ex.: Conta usada para despesas do dia a dia"
              />
            </label>
            <div className="dashboard-account-modal__colors" aria-label="Cor da conta">
              {['#14835e', '#8b5cf6', '#3b82f6', '#b58a4a', '#b74a4a'].map((cor) => (
                <button
                  key={cor}
                  type="button"
                  className={novaConta.cor === cor ? 'is-active' : ''}
                  style={{ backgroundColor: cor }}
                  aria-label={`Selecionar cor ${cor}`}
                  onClick={() => setNovaConta({ ...novaConta, cor })}
                />
              ))}
            </div>
            <footer>
              {contaEditando && (
                <button type="button" className="dashboard-account-modal__delete" onClick={() => setConfirmarExclusaoConta(contaEditando)}>
                  Excluir conta
                </button>
              )}
              <button type="button" onClick={() => { setModalContaAberto(false); setContaEditando(null); }}>Cancelar</button>
              <button type="submit" disabled={salvandoConta}>
                {salvandoConta ? 'Salvando…' : contaEditando ? 'Salvar alterações' : 'Criar conta'}
              </button>
            </footer>
          </form>
        </div>
      )}
    </div>
  );
}

export default Home;
