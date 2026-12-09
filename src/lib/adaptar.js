// Converte as respostas da API para o formato que as telas usam (datas em milissegundos, listas já ordenadas).
import { faixaDe } from './crm.js';

const ms = (iso) => (iso ? Date.parse(iso) : null);

/** '2026-12-08' -> meia-noite local desse dia, em ms. */
const diaParaMs = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d).getTime(); };

export function adaptarCliente(c) {
  const base = {
    id: c.id, nome: c.nome, telefone: c.telefone ?? '',
    saldo: c.saldo, desde: ms(c.desde), ultimo: ms(c.ultimoMovimento) ?? 0, criadoEm: ms(c.criadoEm),
  };
  return { ...base, faixa: faixaDe(base) };
}

/** Linha de lançamento (no extrato ou no relatório). */
const adaptarLinha = (l) => ({
  id: l.id, clienteId: l.clienteId ?? '', nome: l.clienteNome ?? '', tipo: l.tipo, valor: l.valor,
  descricao: l.descricao ?? '', data: ms(l.data), falta: l.falta ?? null,
});

export function adaptarExtrato(e) {
  const lancs = e.lancamentos.map(adaptarLinha); // do mais recente para o mais antigo
  return {
    saldo: e.saldo,
    desde: ms(e.desde),
    lancs,
    falta: Object.fromEntries(lancs.filter((l) => l.tipo === 'fiado').map((l) => [l.id, l.falta ?? l.valor])),
  };
}

export function adaptarMes(r) {
  return {
    ano: r.ano, mes: r.mes - 1, // 0 = janeiro, como o JavaScript usa
    avista: r.avista, fiado: r.fiado, recebido: r.recebido, vendido: r.vendido, entrou: r.entrou,
    aReceber: r.aReceber, taxaRecuperacao: r.taxaRecuperacao ?? null, diasMedios: r.diasMedios ?? null,
    dias: r.dias
      .map((d) => ({
        dia: diaParaMs(d.dia), avista: d.avista, fiado: d.fiado, recebido: d.recebido, vendido: d.vendido,
        entrou: d.entrou, faltaFiado: d.faltaFiado,
        lancs: d.lancamentos.map(adaptarLinha).sort((a, b) => b.data - a.data),
      }))
      .sort((a, b) => b.dia - a.dia),
  };
}

export function adaptarInsights(i) {
  return {
    cobrarHoje: i.cobrarHoje,
    clientes: i.clientes,
    resumoMes: i.resumoMes,
  };
}

export const mesVazio = () => ({ ano: 0, mes: 0, avista: 0, fiado: 0, recebido: 0, vendido: 0, entrou: 0, aReceber: 0, taxaRecuperacao: null, diasMedios: null, dias: [] });
