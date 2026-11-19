import { api } from './api';

export type TipoTransacao = 'Entrada' | 'Saida' | 'Transferencia';
export type StatusTransacao = 'Pago' | 'Recebido' | 'Transferido' | 'Pendente';

export interface Transacao {
  id: number;
  descricao: string;
  detalhe: string | null;
  valor: number;
  tipo: TipoTransacao;
  categoria: string;
  conta: string;
  status: StatusTransacao;
  data: string;
}

export interface ResumoTransacoes {
  totalEntradas: number;
  totalSaidas: number;
  resultado: number;
  quantidadeEntradas: number;
  quantidadeSaidas: number;
  quantidadeTransferencias: number;
}

export interface TransacoesPagina {
  itens: Transacao[];
  resumo: ResumoTransacoes;
  categorias: string[];
  contas: string[];
  pagina: number;
  tamanhoPagina: number;
  totalItens: number;
  totalPaginas: number;
  periodo: string;
}

export interface TransacaoInput {
  descricao: string;
  detalhe: string;
  valor: number;
  tipo: TipoTransacao;
  categoria: string;
  conta: string;
  status: StatusTransacao;
  data: string;
}

export async function listarTransacoes(params: {
  busca?: string;
  periodo?: string;
  categoria?: string;
  conta?: string;
  tipo?: TipoTransacao;
  pagina?: number;
}) {
  const { data } = await api.get<TransacoesPagina>('/api/transacoes', { params });
  return data;
}

export async function criarTransacao(input: TransacaoInput) {
  const { data } = await api.post<Transacao>('/api/transacoes', input);
  return data;
}

export async function atualizarTransacao(id: number, input: TransacaoInput) {
  const { data } = await api.put<Transacao>(`/api/transacoes/${id}`, input);
  return data;
}

export async function excluirTransacao(id: number) {
  await api.delete(`/api/transacoes/${id}`);
}

export async function atualizarCategoria(ids: number[], categoria: string) {
  await api.patch('/api/transacoes/categoria', { ids, categoria });
}

export const formatarValor = (valor: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
