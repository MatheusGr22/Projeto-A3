import { useEffect, useState } from 'react';
import { api } from './api';
import type { Transacao } from './transacoes';

export type IntervaloDashboard = '6m' | '1y' | 'all';

export interface PontoPatrimonio {
  data: string;
  valor: number;
}

export interface DespesaCategoria {
  categoria: string;
  valor: number;
}

export interface MetaFinanceira {
  id: number;
  nome: string;
  valorAtual: number;
  valorAlvo: number;
  icone: string;
}

export interface ContaFinanceira {
  id: number;
  nome: string;
  saldoBase: number;
  icone: string;
  cor: string;
  descricao: string;
}

export interface DashboardData {
  periodo: string;
  patrimonioTotal: number;
  saldoEmContas: number;
  quantidadeContas: number;
  totalInvestido: number;
  receitasMes: number;
  despesasMes: number;
  orcamentoMensal: number | null;
  variacaoOrcamento: number | null;
  percentualPoupado: number | null;
  valorInvestidoNoPeriodo: number;
  variacaoPatrimonio: number | null;
  variacaoPercentualMesAnterior: number | null;
  evolucaoPatrimonio: PontoPatrimonio[];
  despesasPorCategoria: DespesaCategoria[];
  ultimasTransacoes: Transacao[];
  metas: MetaFinanceira[];
  contas: ContaFinanceira[];
}

export interface DashboardState {
  dados: DashboardData | null;
  isLoading: boolean;
  error: string;
  reload: () => void;
}

export async function adicionarValorMeta(id: number, valor: number) {
  const { data } = await api.patch<MetaFinanceira>(
    `/api/dashboard/metas/${id}/adicionar`,
    { valor },
  );
  return data;
}

export async function listarContas() {
  const { data } = await api.get<ContaFinanceira[]>('/api/contas');
  return data;
}

export async function criarConta(input: {
  nome: string;
  saldoInicial: number;
  icone: string;
  cor: string;
  descricao: string;
}) {
  const { data } = await api.post<ContaFinanceira>('/api/contas', input);
  return data;
}

export async function atualizarConta(
  id: number,
  input: {
    nome: string;
    saldoInicial: number;
    icone: string;
    cor: string;
    descricao: string;
  },
) {
  const { data } = await api.put<ContaFinanceira>(`/api/contas/${id}`, input);
  return data;
}

export async function excluirConta(id: number) {
  await api.delete(`/api/contas/${id}`);
}

export function useDashboard(periodo: string, intervalo: IntervaloDashboard, conta: string): DashboardState {
  const requestKey = `${periodo}|${intervalo}|${conta}`;
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{
    dados: DashboardData | null;
    isLoading: boolean;
    error: string;
    requestKey: string;
  }>({
    dados: null,
    isLoading: true,
    error: '',
    requestKey: '',
  });

  useEffect(() => {
    let active = true;

    api.get<DashboardData>('/api/dashboard', {
      params: { periodo: periodo || undefined, intervalo, conta: conta || undefined },
    })
      .then(({ data }) => {
        if (active) setState({ dados: data, isLoading: false, error: '', requestKey });
      })
      .catch(() => {
        if (active) {
          setState({
            dados: null,
            isLoading: false,
            error: 'Não foi possível carregar os dados da Visão Geral.',
            requestKey,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [conta, intervalo, periodo, requestKey, version]);

  const requestMatches = state.requestKey === requestKey;
  return {
    dados: requestMatches ? state.dados : null,
    isLoading: state.isLoading || !requestMatches,
    error: requestMatches ? state.error : '',
    reload: () => setVersion((value) => value + 1),
  };
}
