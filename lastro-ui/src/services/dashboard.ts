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
}

export interface DashboardState {
  dados: DashboardData | null;
  isLoading: boolean;
  error: string;
}

export function useDashboard(periodo: string, intervalo: IntervaloDashboard): DashboardState {
  const requestKey = `${periodo}|${intervalo}`;
  const [state, setState] = useState<DashboardState & { requestKey: string }>({
    dados: null,
    isLoading: true,
    error: '',
    requestKey: '',
  });

  useEffect(() => {
    let active = true;

    api.get<DashboardData>('/api/dashboard', {
      params: { periodo: periodo || undefined, intervalo },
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
  }, [intervalo, periodo, requestKey]);

  const requestMatches = state.requestKey === requestKey;
  return {
    dados: requestMatches ? state.dados : null,
    isLoading: state.isLoading || !requestMatches,
    error: requestMatches ? state.error : '',
  };
}
