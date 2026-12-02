import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  FileDown,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Menu,
  MoreHorizontal,
  Pencil,
  Popcorn,
  Plus,
  Search,
  ShoppingBag,
  TrendingUp,
  Trash2,
  Utensils,
  Wallet,
  Briefcase,
  Car,
  X,
} from 'lucide-react';
import { useAuth } from '../../auth/useAuth';
import { useCountUp } from '../../hooks/useCountUp';
import { Sidebar } from '../../components/Sibebar';
import {
  atualizarCategoria,
  atualizarTransacao,
  criarTransacao,
  excluirTransacao,
  formatarValor,
  listarTransacoes,
  type StatusTransacao,
  type TipoTransacao,
  type Transacao,
  type TransacaoInput,
  type TransacoesPagina,
} from '../../services/transacoes';
import { getApiErrorMessage } from '../../services/api';
import { criarConta, listarContas, type ContaFinanceira } from '../../services/dashboard';
import './Transacoes.css';

const tipoLabels: Record<TipoTransacao, string> = {
  Entrada: 'Entrada',
  Saida: 'Saída',
  Transferencia: 'Transferência',
};

const statusLabels: Record<StatusTransacao, string> = {
  Pago: 'Pago',
  Recebido: 'Recebido',
  Transferido: 'Transferido',
  Pendente: 'Pendente',
};

function initialAccountConta(nome: string, contas: ContaFinanceira[]) {
  const conta = contas.find((item) => item.nome === nome);
  return {
    letra: nome.trim().charAt(0).toLocaleUpperCase('pt-BR') || '?',
    cor: conta?.cor || '#14835e',
  };
}

function accountAvatarStyle(cor: string) {
  return {
    backgroundColor: `${cor}1A`,
    color: cor,
  };
}

const categoriasSaida = [
  { nome: 'Moradia', Icone: Home },
  { nome: 'Alimentação', Icone: Utensils },
  { nome: 'Transporte', Icone: Car },
  { nome: 'Saúde & Bem-estar', Icone: HeartPulse },
  { nome: 'Lazer & Assinaturas', Icone: Popcorn },
  { nome: 'Educação', Icone: GraduationCap },
  { nome: 'Compras & Pessoais', Icone: ShoppingBag },
  { nome: 'Outros', Icone: MoreHorizontal },
] as const;

const categoriasEntrada = [
  { nome: 'Salário', Icone: Briefcase },
  { nome: 'Renda Extra / Freelance', Icone: Laptop },
  { nome: 'Rendimentos', Icone: TrendingUp },
  { nome: 'Reembolso / Outros', Icone: Wallet },
] as const;

const defaultInput: TransacaoInput = {
  descricao: '',
  detalhe: '',
  valor: 0,
  tipo: 'Saida',
  categoria: '',
  conta: '',
  status: 'Pago',
  data: '',
};

function dataAtual() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
}

function nomePeriodo(periodo: string) {
  if (!periodo) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(periodo)) {
    const [ano, mes, dia] = periodo.split('-').map(Number);
    return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
      .format(new Date(ano, mes - 1, dia));
  }
  const [ano, mes] = periodo.split('-').map(Number);
  const texto = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
    .format(new Date(ano, mes - 1, 1));
  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
}

function moverPeriodo(periodo: string, quantidade: number) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(periodo)) {
    const [ano, mes, dia] = periodo.split('-').map(Number);
    const data = new Date(ano, mes - 1, dia + quantidade);
    return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  }
  const [ano, mes] = periodo.split('-').map(Number);
  const data = new Date(ano, mes - 1 + quantidade, 1);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
}

export function Transacoes() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [data, setData] = useState<TransacoesPagina | null>(null);
  const [periodo, setPeriodo] = useState('');
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [conta, setConta] = useState('');
  const [tipo, setTipo] = useState<TipoTransacao | ''>('');
  const [pagina, setPagina] = useState(1);
  const [selecionadas, setSelecionadas] = useState<number[]>([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [transacaoEditando, setTransacaoEditando] = useState<Transacao | null>(null);
  const [form, setForm] = useState<TransacaoInput>(defaultInput);
  const [categoriaLote, setCategoriaLote] = useState('');
  const [atualizacao, setAtualizacao] = useState(0);
  const [menuExportacaoAberto, setMenuExportacaoAberto] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [transacaoExcluindo, setTransacaoExcluindo] = useState<Transacao | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [contasManuais, setContasManuais] = useState<ContaFinanceira[]>([]);
  const [modalContaAberto, setModalContaAberto] = useState(false);
  const [menuContaAberto, setMenuContaAberto] = useState(false);
  const [menuTipoAberto, setMenuTipoAberto] = useState(false);
  const [menuStatusAberto, setMenuStatusAberto] = useState(false);
  const [menuCategoriaAberto, setMenuCategoriaAberto] = useState(false);
  const [novaConta, setNovaConta] = useState({
    nome: '',
    saldoInicial: 0,
    icone: 'wallet',
    cor: '#14835e',
  });
  const [salvandoConta, setSalvandoConta] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const requestRef = useRef(0);
  const { resumo, itens = [], categorias = [], contas = [], totalItens = 0, totalPaginas = 1 } = data ?? {};
  const entradasAnimadas = useCountUp(resumo?.totalEntradas ?? 0, !carregando);
  const saidasAnimadas = useCountUp(resumo?.totalSaidas ?? 0, !carregando);
  const resultadoAnimado = useCountUp(resumo?.resultado ?? 0, !carregando);
  const movimentacoesAnimadas = useCountUp(totalItens, !carregando);
  const categoriasPadraoBase = form.tipo === 'Entrada'
    ? [...categoriasEntrada]
    : form.tipo === 'Saida'
      ? [...categoriasSaida]
      : [{ nome: 'Outros', Icone: MoreHorizontal }];
  const categoriasPadrao = form.categoria &&
    !categoriasPadraoBase.some((item) => item.nome === form.categoria)
      ? [...categoriasPadraoBase, { nome: form.categoria, Icone: MoreHorizontal }]
      : categoriasPadraoBase;
  const categoriasDoFiltro = tipo === 'Entrada'
    ? categoriasEntrada.map((item) => item.nome)
    : tipo === 'Saida'
      ? categoriasSaida.map((item) => item.nome)
      : categorias.map((item) => item);

  const carregar = useCallback(async () => {
    const requestId = ++requestRef.current;
    setCarregando(true);
    setErro('');
    try {
      const resultado = await listarTransacoes({
        busca,
        periodo: periodo || undefined,
        categoria: categoria || undefined,
        conta: conta || undefined,
        tipo: tipo || undefined,
        pagina,
      });
      if (requestId === requestRef.current) {
        setData(resultado);
        if (resultado.pagina !== pagina) setPagina(resultado.pagina);
        if (!periodo) setPeriodo(resultado.periodo);
        setSelecionadas([]);
      }
    } catch (error) {
      if (requestId === requestRef.current) {
        setErro(getApiErrorMessage(error, 'Não foi possível carregar as transações.'));
      }
    } finally {
      if (requestId === requestRef.current) setCarregando(false);
    }
  }, [busca, categoria, conta, pagina, periodo, tipo]);

  useEffect(() => {
    const timer = window.setTimeout(() => void carregar(), 250);
    return () => {
      window.clearTimeout(timer);
      requestRef.current += 1;
    };
  }, [atualizacao, carregar]);

  useEffect(() => {
    document.title = 'Transações | Lastro';
  }, []);

  useEffect(() => {
    let active = true;
    listarContas()
      .then((items) => {
        if (active) setContasManuais(items);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (searchParams.get('nova') !== '1') return;

    setTransacaoEditando(null);
    setForm({
      ...defaultInput,
      tipo: searchParams.get('tipo') === 'Entrada' ? 'Entrada' : 'Saida',
      status: searchParams.get('tipo') === 'Entrada' ? 'Recebido' : 'Pago',
      data: dataAtual(),
    });
    setModalAberto(true);

    const params = new URLSearchParams(searchParams);
    params.delete('nova');
    params.delete('tipo');
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  const fecharSidebar = useCallback(() => {
    setIsSidebarOpen(false);
    menuTriggerRef.current?.focus();
  }, []);

  function abrirCriacao() {
    setTransacaoEditando(null);
    setForm({ ...defaultInput, data: dataAtual() });
    setModalAberto(true);
  }

  async function salvarConta(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSalvandoConta(true);
    try {
      const conta = await criarConta(novaConta);
      setContasManuais((itens) => [...itens, conta]);
      setForm((atual) => ({ ...atual, conta: conta.nome }));
      setMenuContaAberto(false);
      setModalContaAberto(false);
      setNovaConta({ nome: '', saldoInicial: 0, icone: 'wallet', cor: '#14835e' });
      toast.success('Conta criada com sucesso!');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível criar a conta.'));
    } finally {
      setSalvandoConta(false);
    }
  }

  function abrirEdicao(transacao: Transacao) {
    setTransacaoEditando(transacao);
    setForm({
      descricao: transacao.descricao,
      detalhe: transacao.detalhe ?? '',
      valor: transacao.valor,
      tipo: transacao.tipo,
      categoria: transacao.categoria,
      conta: transacao.conta,
      status: transacao.status,
      data: transacao.data.slice(0, 10),
    });
    setModalAberto(true);
  }

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.conta.trim()) {
      const mensagem = 'Selecione uma conta para a transação.';
      setErro(mensagem);
      toast.error(mensagem);
      return;
    }
    if (!form.categoria.trim()) {
      const mensagem = 'Selecione uma categoria para a transação.';
      setErro(mensagem);
      toast.error(mensagem);
      return;
    }
    setSalvando(true);
    setErro('');
    try {
      if (transacaoEditando) {
        await atualizarTransacao(transacaoEditando.id, form);
        toast.success('Transação atualizada com sucesso!');
      } else {
        await criarTransacao(form);
        toast.success('Transação cadastrada com sucesso!');
      }
      setModalAberto(false);
      setAtualizacao((valor) => valor + 1);
    } catch (error) {
      const mensagem = getApiErrorMessage(error, 'Não foi possível salvar a transação.');
      setErro(mensagem);
      toast.error(mensagem);
    } finally {
      setSalvando(false);
    }
  }

  async function remover() {
    if (!transacaoExcluindo) return;
    setExcluindo(true);
    try {
      await excluirTransacao(transacaoExcluindo.id);
      setTransacaoExcluindo(null);
      toast.success('Transação excluída com sucesso!');
      setAtualizacao((valor) => valor + 1);
    } catch (error) {
      const mensagem = getApiErrorMessage(error, 'Não foi possível excluir a transação.');
      setErro(mensagem);
      toast.error(mensagem);
    } finally {
      setExcluindo(false);
    }
  }

  async function exportar(formato: 'csv' | 'xlsx' | 'pdf') {
    setMenuExportacaoAberto(false);
    setExportando(true);
    const toastId = toast.loading('Gerando arquivo…');
    try {
      const transacoes: Transacao[] = [];
      let paginaExportacao = 1;
      let totalPaginasExportacao = 1;
      do {
        const resultado = await listarTransacoes({
          busca,
          periodo: periodo || undefined,
          categoria: categoria || undefined,
          conta: conta || undefined,
          tipo: tipo || undefined,
          pagina: paginaExportacao,
        });
        transacoes.push(...resultado.itens);
        totalPaginasExportacao = resultado.totalPaginas;
        paginaExportacao += 1;
      } while (paginaExportacao <= totalPaginasExportacao);

      if (transacoes.length === 0) {
        toast.error('Não há transações para exportar com estes filtros.', { id: toastId });
        return;
      }

      const nomeBase = `transacoes-${periodo || 'todos-os-periodos'}`;
      const linhas = transacoes.map((item) => [
        item.descricao,
        item.categoria,
        tipoLabels[item.tipo],
        new Intl.DateTimeFormat('pt-BR').format(new Date(`${item.data.slice(0, 10)}T12:00:00`)),
        formatarValor(item.valor),
        statusLabels[item.status],
      ]);

      if (formato === 'csv') {
        const cabecalho = ['Descrição', 'Categoria', 'Tipo', 'Data', 'Valor', 'Status'];
        const csv = [cabecalho, ...linhas]
          .map((linha) => linha.map((valor) => `"${String(valor).replaceAll('"', '""')}"`).join(';'))
          .join('\r\n');
        const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${nomeBase}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      } else if (formato === 'xlsx') {
        const XLSX = await import('xlsx');
        const planilha = XLSX.utils.json_to_sheet(transacoes.map((item) => ({
          Descrição: item.descricao,
          Categoria: item.categoria,
          Tipo: tipoLabels[item.tipo],
          Data: new Intl.DateTimeFormat('pt-BR').format(new Date(`${item.data.slice(0, 10)}T12:00:00`)),
          Valor: formatarValor(item.valor),
          Status: statusLabels[item.status],
        })));
        const pasta = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(pasta, planilha, 'Transações');
        XLSX.writeFile(pasta, `${nomeBase}.xlsx`);
      } else {
        const [{ jsPDF }, { default: autoTable }] = await Promise.all([
          import('jspdf'),
          import('jspdf-autotable'),
        ]);
        const pdf = new jsPDF();
        pdf.setFontSize(14);
        pdf.text('Transações - Lastro', 14, 16);
        autoTable(pdf, {
          startY: 22,
          head: [['Descrição', 'Categoria', 'Tipo', 'Data', 'Valor', 'Status']],
          body: linhas,
          styles: { fontSize: 8 },
          headStyles: { fillColor: [20, 125, 90] },
        });
        pdf.save(`${nomeBase}.pdf`);
      }
      toast.success('Exportação concluída com sucesso!', { id: toastId });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível gerar o arquivo.'), { id: toastId });
    } finally {
      setExportando(false);
    }
  }

  async function aplicarCategoria() {
    if (!categoriaLote.trim() || selecionadas.length === 0) return;
    try {
      await atualizarCategoria(selecionadas, categoriaLote.trim());
      setCategoriaLote('');
      setAtualizacao((valor) => valor + 1);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível atualizar as categorias.'));
    }
  }

  function alternarSelecao(id: number) {
    setSelecionadas((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
  }

  function alternarTodas() {
    setSelecionadas((ids) => ids.length === itens.length ? [] : itens.map((item) => item.id));
  }

  return (
    <div className="lastro-dashboard transactions-dashboard">
      <Sidebar isMobileOpen={isSidebarOpen} onMobileClose={fecharSidebar} />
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
              onClick={() => setIsSidebarOpen((aberto) => !aberto)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <span>Meu espaço</span><span aria-hidden="true">/</span>
            <span className="dashboard-breadcrumb__current">Transações</span>
          </div>
          <div className="dashboard-account-status">
            <span className="dashboard-demo-badge">{user?.ehDemonstracao ? 'Conta de demonstração' : 'Sessão ativa'}</span>
            <button className="dashboard-notifications" type="button" aria-label="Ajuda">
              <CircleHelp size={17} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="dashboard-content transactions-content">
          <section className="transactions-heading">
            <div>
              <p className="dashboard-eyebrow">ACOMPANHE CADA MOVIMENTO.</p>
              <h1>Transações</h1>
              <p className="dashboard-description">Receitas, despesas e transferências em um só lugar.</p>
            </div>
            <div className="transactions-heading__actions">
              <div className="transactions-export">
                <button
                  className="transactions-button transactions-button--secondary"
                  type="button"
                  disabled={exportando}
                  aria-expanded={menuExportacaoAberto}
                  onClick={() => setMenuExportacaoAberto((aberto) => !aberto)}
                >
                  <FileDown size={16} aria-hidden="true" />
                  {exportando ? 'Gerando…' : 'Exportar'}
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                {menuExportacaoAberto && (
                  <div className="transactions-export__menu" role="menu">
                    <button type="button" role="menuitem" onClick={() => void exportar('xlsx')}>Excel (.xlsx)</button>
                    <button type="button" role="menuitem" onClick={() => void exportar('csv')}>CSV (.csv)</button>
                    <button type="button" role="menuitem" onClick={() => void exportar('pdf')}>PDF (.pdf)</button>
                  </div>
                )}
              </div>
              <button className="transactions-button transactions-button--primary" type="button" onClick={abrirCriacao}>
                <Plus size={16} aria-hidden="true" /> Nova transação
              </button>
            </div>
          </section>

          <section className="transactions-toolbar" aria-label="Período das transações">
            <div className="transactions-month">
              <button type="button" aria-label="Mês anterior" disabled={!periodo} onClick={() => { setPeriodo(moverPeriodo(periodo, -1)); setPagina(1); }}>
                <ArrowLeft size={17} aria-hidden="true" />
              </button>
              <CalendarDays size={17} aria-hidden="true" />
              <label className="transactions-date-picker">
                <strong>{nomePeriodo(periodo) || 'Carregando período'}</strong>
                <input
                  type="date"
                  lang="pt-BR"
                  value={periodo}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(event) => {
                    setPeriodo(event.target.value);
                    setPagina(1);
                  }}
                  aria-label="Selecionar data das transações"
                />
              </label>
              <button type="button" aria-label="Próximo período" disabled={!periodo || periodo >= new Date().toISOString().slice(0, 10)} onClick={() => { setPeriodo(moverPeriodo(periodo, 1)); setPagina(1); }}>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
            <span className="transactions-count">{Math.round(movimentacoesAnimadas)} movimentações</span>
          </section>

          <section className="transactions-summary" aria-label="Resumo do período">
            <article className="transactions-summary-card">
              <div><span>Entradas</span><ArrowUpRight size={18} aria-hidden="true" /></div>
              <strong>{carregando ? '…' : formatarValor(entradasAnimadas)}</strong>
              <small>{resumo?.quantidadeEntradas ?? 0} entradas no período</small>
            </article>
            <article className="transactions-summary-card">
              <div><span>Saídas</span><ArrowDownLeft size={18} aria-hidden="true" /></div>
              <strong>{carregando ? '…' : formatarValor(saidasAnimadas)}</strong>
              <small>{resumo?.quantidadeSaidas ?? 0} despesas no período</small>
            </article>
            <article className="transactions-summary-card transactions-summary-card--featured">
              <div><span>Resultado do período</span><ArrowLeftRight size={18} aria-hidden="true" /></div>
              <strong>{carregando ? '…' : formatarValor(resultadoAnimado)}</strong>
              <small>Entradas menos saídas realizadas</small>
            </article>
          </section>

          <section className="transactions-list" aria-labelledby="transactions-list-title">
            <div className="transactions-list__heading">
              <div>
                <h2 id="transactions-list-title">Todas as transações</h2>
                <p>Consulte e organize suas movimentações financeiras.</p>
              </div>
              <label className="transactions-search">
                <Search size={16} aria-hidden="true" />
                <span className="visually-hidden">Buscar transações</span>
                <input value={busca} onChange={(event) => { setBusca(event.target.value); setPagina(1); }} placeholder="Buscar transação" />
              </label>
            </div>

            <div className="transactions-filters">
              <div className="transactions-tabs" role="group" aria-label="Filtrar por tipo">
                {(['', 'Entrada', 'Saida', 'Transferencia'] as const).map((value) => (
                  <button
                    key={value || 'todos'}
                    className={tipo === value ? 'is-active' : ''}
                    type="button"
                    aria-pressed={tipo === value}
                    onClick={() => { setTipo(value); setCategoria(''); setPagina(1); }}
                  >
                    {value ? tipoLabels[value] : 'Todas'}
                  </button>
                ))}
              </div>
              <label className="transactions-select">
                <span className="visually-hidden">Filtrar por categoria</span>
                <select value={categoria} onChange={(event) => { setCategoria(event.target.value); setPagina(1); }}>
                  <option value="">Todas as categorias</option>
                  {[...new Set([...categoriasDoFiltro, ...categorias])].map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
              <label className="transactions-select">
                <span className="visually-hidden">Filtrar por conta</span>
                <select value={conta} onChange={(event) => { setConta(event.target.value); setPagina(1); }}>
                  <option value="">Todas as contas</option>
                  {contas.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
            </div>

            {selecionadas.length > 0 && (
              <div className="transactions-bulk">
                <span>{selecionadas.length} selecionada(s)</span>
                <input aria-label="Nova categoria em lote" value={categoriaLote} onChange={(event) => setCategoriaLote(event.target.value)} placeholder="Nova categoria" />
                <button type="button" onClick={() => void aplicarCategoria()}><Check size={15} aria-hidden="true" /> Aplicar categoria</button>
                <button className="transactions-bulk__clear" type="button" onClick={() => setSelecionadas([])}>Limpar</button>
              </div>
            )}

            {erro && <p className="transactions-error" role="alert">{erro}</p>}
            <div className="transactions-table-wrap">
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th><input type="checkbox" aria-label="Selecionar todas as transações desta página" checked={itens.length > 0 && selecionadas.length === itens.length} onChange={alternarTodas} /></th>
                    <th>Descrição</th><th>Categoria</th><th>Data</th><th>Conta</th><th>Status</th><th className="transactions-table__amount">Valor</th><th><span className="visually-hidden">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {carregando ? (
                    <tr><td className="transactions-table__message" colSpan={8}>Carregando transações…</td></tr>
                  ) : itens.length === 0 ? (
                    <tr><td className="transactions-table__message" colSpan={8}>{erro ? 'Não foi possível exibir os dados.' : 'Nenhuma transação encontrada neste período.'}</td></tr>
                  ) : itens.map((item) => (
                    <tr key={item.id}>
                      <td><input type="checkbox" aria-label={`Selecionar ${item.descricao}`} checked={selecionadas.includes(item.id)} onChange={() => alternarSelecao(item.id)} /></td>
                      <td>
                        <span className={`transactions-type-icon transactions-type-icon--${item.tipo.toLocaleLowerCase('pt-BR')}`}>
                          {item.tipo === 'Entrada' ? <ArrowUpRight size={16} aria-hidden="true" /> : item.tipo === 'Saida' ? <ArrowDownLeft size={16} aria-hidden="true" /> : <ArrowLeftRight size={16} aria-hidden="true" />}
                        </span>
                        <span className="transactions-description"><strong>{item.descricao}</strong><small>{item.detalhe || tipoLabels[item.tipo]}</small></span>
                      </td>
                      <td><span className="transactions-category">{item.categoria}</span></td>
                      <td>{new Intl.DateTimeFormat('pt-BR').format(new Date(`${item.data.slice(0, 10)}T12:00:00`))}</td>
                      <td>
                        {(() => {
                          const conta = initialAccountConta(item.conta, contasManuais);
                          return (
                            <span className="transactions-account-name">
                              <span className="account-avatar" style={accountAvatarStyle(conta.cor)} aria-hidden="true">
                                {conta.letra}
                              </span>
                              <span>{item.conta}</span>
                            </span>
                          );
                        })()}
                      </td>
                      <td><span className={`transactions-status transactions-status--${item.status.toLocaleLowerCase('pt-BR')}`}>{statusLabels[item.status]}</span></td>
                      <td className={`transactions-table__amount transactions-amount--${item.tipo.toLocaleLowerCase('pt-BR')}`}>
                        {item.tipo === 'Entrada' ? '+' : item.tipo === 'Saida' ? '−' : ''}{formatarValor(item.valor)}
                      </td>
                      <td>
                        <div className="transactions-row-actions">
                          <button type="button" aria-label={`Editar ${item.descricao}`} onClick={() => abrirEdicao(item)}><Pencil size={15} aria-hidden="true" /></button>
                          <button type="button" aria-label={`Excluir ${item.descricao}`} onClick={() => setTransacaoExcluindo(item)}><Trash2 size={15} aria-hidden="true" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <footer className="transactions-pagination">
              <span>Exibindo {itens.length ? (pagina - 1) * 10 + 1 : 0}–{Math.min(pagina * 10, totalItens)} de {totalItens}</span>
              <div>
                <button type="button" aria-label="Página anterior" disabled={pagina <= 1 || carregando} onClick={() => setPagina((atual) => atual - 1)}><ArrowLeft size={16} aria-hidden="true" /></button>
                <span>Página {data?.pagina ?? pagina} de {totalPaginas}</span>
                <button type="button" aria-label="Próxima página" disabled={pagina >= totalPaginas || carregando} onClick={() => setPagina((atual) => atual + 1)}><ArrowRight size={16} aria-hidden="true" /></button>
              </div>
            </footer>
          </section>
        </div>
      </main>

      {modalAberto && (
        <div className="transactions-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !salvando) setModalAberto(false); }}>
          <form className="transactions-modal" role="dialog" aria-modal="true" aria-labelledby="transactions-modal-title" onSubmit={(event) => void salvar(event)}>
            <header><div><h2 id="transactions-modal-title">{transacaoEditando ? 'Editar transação' : 'Nova transação'}</h2><p>Preencha os dados da movimentação.</p></div><button type="button" aria-label="Fechar" onClick={() => setModalAberto(false)}><X size={19} aria-hidden="true" /></button></header>
            <label>Descrição<input required minLength={2} maxLength={120} placeholder="Ex.: Pagamento do aluguel" value={form.descricao} onChange={(event) => setForm({ ...form, descricao: event.target.value })} /></label>
            <label>Detalhe (opcional)<input maxLength={180} placeholder="Adicione uma descrição (opcional)" value={form.detalhe} onChange={(event) => setForm({ ...form, detalhe: event.target.value })} /></label>
            <div className="transactions-modal__grid">
              <label>Valor (R$)<input required type="number" min="0.01" step="0.01" placeholder="Informe o valor" value={form.valor || ''} onChange={(event) => setForm({ ...form, valor: Number(event.target.value) })} /></label>
              <label>Data<input required type="date" lang="pt-BR" value={form.data} onChange={(event) => setForm({ ...form, data: event.target.value })} /></label>
            </div>
            <div className="transactions-modal__grid">
              <div className="transactions-custom-select">
                <span>Tipo</span>
                <button type="button" className="transactions-custom-select__trigger" aria-expanded={menuTipoAberto} onClick={() => setMenuTipoAberto((aberto) => !aberto)}>
                  <span>{tipoLabels[form.tipo]}</span><ChevronDown size={14} aria-hidden="true" />
                </button>
                {menuTipoAberto && (
                  <div className="transactions-custom-select__menu" role="listbox">
                    {(['Entrada', 'Saida', 'Transferencia'] as TipoTransacao[]).map((tipo) => (
                      <button key={tipo} type="button" role="option" aria-selected={form.tipo === tipo} className={form.tipo === tipo ? 'is-active' : ''} onClick={() => {
                        setForm({ ...form, tipo, categoria: '', status: tipo === 'Entrada' ? 'Recebido' : tipo === 'Transferencia' ? 'Transferido' : 'Pago' });
                        setMenuTipoAberto(false);
                      }}>
                        <span>{tipoLabels[tipo]}</span>{form.tipo === tipo && <Check size={14} aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="transactions-custom-select">
                <span>Status</span>
                <button type="button" className="transactions-custom-select__trigger" aria-expanded={menuStatusAberto} onClick={() => setMenuStatusAberto((aberto) => !aberto)}>
                  <span>{statusLabels[form.status]}</span><ChevronDown size={14} aria-hidden="true" />
                </button>
                {menuStatusAberto && (
                  <div className="transactions-custom-select__menu" role="listbox">
                    {(['Pago', 'Recebido', 'Transferido', 'Pendente'] as StatusTransacao[]).map((status) => (
                      <button key={status} type="button" role="option" aria-selected={form.status === status} className={form.status === status ? 'is-active' : ''} onClick={() => {
                        setForm({ ...form, status });
                        setMenuStatusAberto(false);
                      }}>
                        <span>{statusLabels[status]}</span>{form.status === status && <Check size={14} aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="transactions-category-field">
              <span>Categoria</span>
              <div className="transactions-custom-select">
                <button type="button" className="transactions-custom-select__trigger" aria-expanded={menuCategoriaAberto} onClick={() => setMenuCategoriaAberto((aberto) => !aberto)}>
                  {(() => {
                    const categoria = categoriasPadrao.find((item) => item.nome === form.categoria);
                    const Icone = categoria?.Icone;
                    return (
                      <>
                        {Icone ? <Icone size={16} aria-hidden="true" /> : null}
                        <span>{form.categoria || 'Selecione uma categoria'}</span>
                        <ChevronDown size={14} aria-hidden="true" />
                      </>
                    );
                  })()}
                </button>
                {menuCategoriaAberto && (
                  <div className="transactions-custom-select__menu" role="listbox">
                    {categoriasPadrao.map(({ nome, Icone }) => (
                      <button key={nome} type="button" role="option" aria-selected={form.categoria === nome} className={form.categoria === nome ? 'is-active' : ''} onClick={() => {
                        setForm({ ...form, categoria: nome });
                        setMenuCategoriaAberto(false);
                      }}>
                        <Icone size={16} aria-hidden="true" />
                        <span>{nome}</span>
                        {form.categoria === nome && <Check size={14} aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="transactions-modal__grid">
              <div className="transactions-account-picker">
                <span className="transactions-account-picker__label">Conta</span>
                <button
                  className="transactions-account-picker__trigger"
                  type="button"
                  aria-expanded={menuContaAberto}
                  onClick={() => setMenuContaAberto((aberto) => !aberto)}
                >
                  {form.conta ? (() => {
                    const conta = initialAccountConta(form.conta, contasManuais);
                    return (
                      <>
                        <span className="account-avatar" style={accountAvatarStyle(conta.cor)} aria-hidden="true">
                          {conta.letra}
                        </span>
                        <span>{form.conta}</span>
                      </>
                    );
                  })() : (
                    <span>Selecione uma conta</span>
                  )}
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                {menuContaAberto && (
                  <div className="transactions-account-picker__menu" role="listbox" aria-label="Contas">
                    {[...new Map([
                      ...contasManuais.map((item) => [item.nome, item] as const),
                      ...contas.map((nome) => [nome, { nome, cor: '#14835e', id: 0, saldoBase: 0, icone: 'wallet' }] as const),
                    ]).values()].map((conta) => (
                      <button
                        key={conta.id ? `${conta.id}-${conta.nome}` : conta.nome}
                        type="button"
                        role="option"
                        aria-selected={form.conta === conta.nome}
                        className={form.conta === conta.nome ? 'is-active' : ''}
                        onClick={() => {
                          setForm({ ...form, conta: conta.nome });
                          setMenuContaAberto(false);
                        }}
                      >
                        <span className="account-avatar" style={accountAvatarStyle(conta.cor)} aria-hidden="true">
                          {conta.nome.trim().charAt(0).toLocaleUpperCase('pt-BR')}
                        </span>
                        <span>{conta.nome}</span>
                        {form.conta === conta.nome && <Check size={14} aria-hidden="true" />}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="transactions-account-picker__add"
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
            {erro && <p className="transactions-error" role="alert">{erro}</p>}
            <footer><button className="transactions-button transactions-button--secondary" type="button" onClick={() => setModalAberto(false)}>Cancelar</button><button className="transactions-button transactions-button--primary" type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar transação'}</button></footer>
          </form>
        </div>
      )}

      {modalContaAberto && (
        <div
          className="transactions-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !salvandoConta) setModalContaAberto(false);
          }}
        >
          <form className="transactions-modal transactions-account-modal" onSubmit={(event) => void salvarConta(event)}>
            <header>
              <div>
                <h2>Nova conta</h2>
                <p>Cadastre apenas um apelido e um saldo inicial.</p>
              </div>
              <button type="button" aria-label="Fechar" onClick={() => setModalContaAberto(false)}><X size={19} aria-hidden="true" /></button>
            </header>
            <label>
              Apelido da conta
              <input
                required
                minLength={2}
                maxLength={60}
                value={novaConta.nome}
                onChange={(event) => setNovaConta({ ...novaConta, nome: event.target.value })}
                placeholder="Ex.: Carteira física"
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
            <div className="transactions-account-modal__colors">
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
              <button className="transactions-button transactions-button--secondary" type="button" onClick={() => setModalContaAberto(false)}>Cancelar</button>
              <button className="transactions-button transactions-button--primary" type="submit" disabled={salvandoConta}>
                {salvandoConta ? 'Criando…' : 'Criar conta'}
              </button>
            </footer>
          </form>
        </div>
      )}

      {transacaoExcluindo && (
        <div className="transactions-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !excluindo) setTransacaoExcluindo(null);
        }}>
          <div className="transactions-modal transactions-delete-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-modal-title" aria-describedby="delete-modal-description">
            <header>
              <div>
                <h2 id="delete-modal-title">Excluir transação?</h2>
                <p id="delete-modal-description">
                  Tem certeza de que deseja excluir <strong>{transacaoExcluindo.descricao}</strong>? Essa ação não poderá ser desfeita.
                </p>
              </div>
            </header>
            <footer>
              <button
                className="transactions-button transactions-button--secondary"
                type="button"
                disabled={excluindo}
                onClick={() => setTransacaoExcluindo(null)}
              >
                Cancelar
              </button>
              <button
                className="transactions-button transactions-button--danger"
                type="button"
                disabled={excluindo}
                onClick={() => void remover()}
              >
                {excluindo ? 'Excluindo…' : 'Excluir transação'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
