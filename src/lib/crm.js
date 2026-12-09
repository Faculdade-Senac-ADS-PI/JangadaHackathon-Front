// Visão de CRM da carteira (sem React). Os dados vêm da API já adaptados (ver adaptar.js):
// clientes com saldo/desde e dois relatórios mensais (o mês atual e o anterior).
import { DIA, diasDesde } from './formato.js';

/** Faixas do funil de cobrança, da mais tranquila à mais urgente (+ quem não deve). */
export const FAIXAS = [
  { id: 'recente', nome: 'Tranquilo', dica: 'até 14 dias' },
  { id: 'atencao', nome: 'Atenção', dica: '15 a 30 dias' },
  { id: 'atrasado', nome: 'Cobrar já', dica: 'mais de 30 dias' },
  { id: 'quitado', nome: 'Tudo pago', dica: 'sem dívida' },
];
export const nomeDaFaixa = (id) => FAIXAS.find((f) => f.id === id)?.nome ?? '';

/** Em qual faixa o cliente está, pela idade do fiado mais antigo ainda em aberto. */
export function faixaDe(c, agora = Date.now()) {
  if (!(c.saldo > 0)) return 'quitado';
  const dias = diasDesde(c.desde, agora);
  if (dias > 30) return 'atrasado';
  if (dias > 14) return 'atencao';
  return 'recente';
}

/** Quantos clientes e quanto dinheiro há em cada faixa. */
export function funil(lista, agora = Date.now()) {
  return FAIXAS.map((f) => {
    const dela = lista.filter((c) => faixaDe(c, agora) === f.id);
    return { ...f, qtd: dela.length, total: dela.reduce((s, c) => s + Math.max(0, c.saldo), 0) };
  });
}

/** Meia-noite local do dia de `t`. */
export function inicioDia(t) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

const ZERO = { avista: 0, fiado: 0, recebido: 0, vendido: 0, entrou: 0 };

/** Todos os dias com movimento dos relatórios carregados (mês atual e anterior). */
const diasCarregados = (dados) => [...(dados.mes?.dias ?? []), ...(dados.mesAnterior?.dias ?? [])];

/** Totais de hoje, tirados do relatório do mês atual. */
export function totaisDeHoje(dados, agora = Date.now()) {
  const hoje = inicioDia(agora);
  return diasCarregados(dados).find((d) => d.dia === hoje) ?? ZERO;
}

/** Números do topo da tela. `lista` são os clientes com saldo. */
export function kpis(lista, dados, agora = Date.now()) {
  const devedores = lista.filter((c) => c.saldo > 0);
  return {
    clientes: lista.length,
    aReceber: devedores.reduce((s, c) => s + c.saldo, 0),
    devedores: devedores.length,
    atrasados: devedores.filter((c) => faixaDe(c, agora) === 'atrasado').length,
    hoje: totaisDeHoje(dados, agora),
  };
}

/** Os últimos lançamentos, do mais novo para o mais antigo, já com o nome do cliente. */
export function atividadeRecente(dados, quantos = 8) {
  return diasCarregados(dados)
    .flatMap((d) => d.lancs)
    .sort((a, b) => b.data - a.data)
    .slice(0, quantos)
    .map((l) => ({ id: l.id, tipo: l.tipo, valor: l.valor, data: l.data, descricao: l.descricao, nome: l.nome }));
}

/** Vendas dos últimos `dias` dias (o último é hoje): [{ dia, vendido, entrou }]. */
export function vendasPorDia(dados, dias = 14, agora = Date.now()) {
  const hoje = inicioDia(agora);
  const porDia = new Map(diasCarregados(dados).map((d) => [d.dia, d]));
  return Array.from({ length: dias }, (_, i) => {
    const dia = new Date(hoje - (dias - 1 - i) * DIA + 12 * 3600000); // meio do dia: evita erro em horário de verão
    const chave = inicioDia(dia.getTime());
    const d = porDia.get(chave);
    return { dia: chave, vendido: d?.vendido ?? 0, entrou: d?.entrou ?? 0 };
  });
}
