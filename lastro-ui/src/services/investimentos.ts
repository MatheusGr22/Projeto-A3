import { useEffect, useState } from 'react';
import { api } from './api';

export interface Investimento {
  id: number;
  ativo: string;
  valorAplicado: number;
  taxaRendimento: number;
  rendimentoAnualEstimado: number;
  dataAplicacao: string;
  tipo: 'RendaFixa' | 'Acoes' | 'FundosImobiliarios' | 'Criptomoedas';
}

export interface InvestimentosState {
  investimentos: Investimento[];
  isLoading: boolean;
  error: string;
  reload: () => void;
}

export interface InvestimentoInput {
  ativo: string;
  valorAplicado: number;
  taxaRendimento: number;
  tipo: Investimento['tipo'];
  dataAplicacao: string;
}

export function useInvestimentos(): InvestimentosState {
  const [state, setState] = useState<InvestimentosState>({
    investimentos: [],
    isLoading: true,
    error: '',
    reload: () => undefined,
  });
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let active = true;

    api.get<Investimento[]>('/api/investimentos')
      .then(({ data }) => {
        if (active) setState({
          investimentos: data,
          isLoading: false,
          error: '',
          reload: () => setVersao((valor) => valor + 1),
        });
      })
      .catch(() => {
        if (active) {
          setState({
            investimentos: [],
            isLoading: false,
            error: 'Não foi possível carregar os investimentos. Tente novamente.',
            reload: () => setVersao((valor) => valor + 1),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [versao]);

  return state;
}

export async function criarInvestimento(input: InvestimentoInput) {
  const { data } = await api.post<Investimento>('/api/investimentos', input);
  return data;
}

export const formatarMoeda = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

export const nomeTipoInvestimento: Record<Investimento['tipo'], string> = {
  RendaFixa: 'Renda fixa',
  Acoes: 'Ações',
  FundosImobiliarios: 'Fundos imobiliários',
  Criptomoedas: 'Criptomoedas',
};
