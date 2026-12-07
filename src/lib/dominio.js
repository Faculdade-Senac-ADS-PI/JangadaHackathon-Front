// Regras de negócio puras (sem React) — testadas com `npm test`.
import { DIA, normal, novoId } from './formato.js';

export const estadoVazio = () => ({
  codigo: null,
  config: { loja: '', pix: '', atualizadoEm: 0 },
  clientes: [],
  lancamentos: [],
});

const ativos = (lista) => lista.filter((r) => !r.removido);
export const clientesAtivos = (d) => ativos(d.clientes);
export const lancamentosAtivos = (d) => ativos(d.lancamentos);

export function buscarClientePorNome(d, nome) {
  const n = normal(nome);
  return n ? clientesAtivos(d).find((c) => normal(c.nome) === n) : undefined;
}

/**
 * Situação de um cliente: saldo, data do fiado mais antigo ainda em aberto
 * (pagamentos abatem os fiados mais antigos primeiro — FIFO) e prazos de recebimento.
 */
export function situacao(d, clienteId) {
  const lancs = lancamentosAtivos(d).filter((l) => l.clienteId === clienteId).sort((a, b) => a.data - b.data);
  const abertos = [];
  const prazos = [];
  const falta = {}; // id do fiado -> quanto ainda falta pagar dele
  let saldo = 0;
  for (const l of lancs) {
    if (l.tipo === 'fiado') {
      saldo += l.valor;
      abertos.push({ id: l.id, data: l.data, resta: l.valor });
      falta[l.id] = l.valor;
    } else {
      saldo -= l.valor;
      let pag = l.valor;
      while (pag > 0 && abertos.length) {
        const f = abertos[0];
        const usa = Math.min(f.resta, pag);
        f.resta -= usa;
        falta[f.id] = f.resta;
        pag -= usa;
        if (f.resta === 0) {
          prazos.push({ pagoEm: l.data, dias: (l.data - f.data) / DIA });
          abertos.shift();
        }
      }
    }
  }
  return {
    saldo,
    desde: abertos.length ? abertos[0].data : null,
    prazos,
    falta,
    ultimo: lancs.length ? lancs[lancs.length - 1].data : 0,
    lancs,
  };
}

export const clientesComSituacao = (d) => clientesAtivos(d).map((c) => ({ ...c, ...situacao(d, c.id) }));

// ---------- Totais (dia e mês) ----------

/** Meia-noite do dia de `t`, no fuso do aparelho. */
export function inicioDia(t) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
const diaSeguinte = (t) => { const d = new Date(t); d.setDate(d.getDate() + 1); return d.getTime(); };

/** Soma lançamentos por tipo. vendido = à vista + fiado; entrou = dinheiro que entrou no caixa. */
export function totais(lancs) {
  const t = { avista: 0, fiado: 0, recebido: 0 };
  for (const l of lancs) {
    if (l.tipo === 'avista') t.avista += l.valor;
    else if (l.tipo === 'fiado') t.fiado += l.valor;
    else t.recebido += l.valor;
  }
  return { ...t, vendido: t.avista + t.fiado, entrou: t.avista + t.recebido };
}

export function resumoDia(d, agora = Date.now()) {
  const ini = inicioDia(agora);
  const fim = diaSeguinte(ini);
  return totais(lancamentosAtivos(d).filter((l) => l.data >= ini && l.data < fim));
}

/** Clientes devendo há mais de 30 dias, do mais antigo para o mais novo. */
export function atrasados(d, agora = Date.now()) {
  return clientesComSituacao(d)
    .filter((c) => c.saldo > 0 && agora - c.desde > 30 * DIA)
    .sort((a, b) => a.desde - b.desde);
}

/** A "Agenda": totais do mês, indicadores e a lista de dias com movimento. mes: 0 = janeiro. */
export function resumoMes(d, ano, mes) {
  const ini = new Date(ano, mes, 1).getTime();
  const fim = new Date(ano, mes + 1, 1).getTime();
  const lancs = lancamentosAtivos(d);
  const doMes = lancs.filter((l) => l.data >= ini && l.data < fim);
  const t = totais(doMes);

  // % recuperado: recebido no mês ÷ (o que já estava em aberto + fiado novo do mês)
  const antes = totais(lancs.filter((l) => l.data < ini));
  const base = Math.max(0, antes.fiado - antes.recebido) + t.fiado;

  // quanto ficou a receber no fim do mês (ou agora, se for o mês atual)
  const aReceber = clientesAtivos(d).reduce((soma, c) => {
    const s = totais(lancs.filter((l) => l.clienteId === c.id && l.data < fim));
    return soma + Math.max(0, s.fiado - s.recebido);
  }, 0);

  const situacoes = clientesComSituacao(d);
  const prazos = situacoes.flatMap((c) => c.prazos).filter((p) => p.pagoEm >= ini && p.pagoEm < fim);
  // quanto falta (hoje) de cada fiado, já descontando pagamentos parciais
  const falta = Object.assign({}, ...situacoes.map((c) => c.falta));

  const porDia = new Map();
  for (const l of doMes) {
    const dia = inicioDia(l.data);
    if (!porDia.has(dia)) porDia.set(dia, []);
    porDia.get(dia).push(l.tipo === 'fiado' ? { ...l, falta: falta[l.id] ?? l.valor } : l);
  }
  const dias = [...porDia.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([dia, ls]) => ({
      dia,
      ...totais(ls),
      faltaFiado: ls.reduce((s, l) => s + (l.tipo === 'fiado' ? l.falta : 0), 0),
      lancs: ls.sort((a, b) => b.data - a.data),
    }));

  return {
    ...t,
    aReceber,
    taxaRecuperacao: base ? t.recebido / base : null,
    diasMedios: prazos.length ? prazos.reduce((s, p) => s + p.dias, 0) / prazos.length : null,
    dias,
  };
}

// ---------- Sincronização ----------

function mesclarLista(a, b) {
  const mapa = new Map(a.map((r) => [r.id, r]));
  for (const r of b) {
    const atual = mapa.get(r.id);
    if (!atual || r.atualizadoEm > atual.atualizadoEm) mapa.set(r.id, r);
  }
  return [...mapa.values()];
}

/** Junta dois estados registro a registro: vence quem foi alterado por último. */
export function mesclar(local, remoto) {
  return {
    ...local,
    config: (remoto.config?.atualizadoEm ?? 0) > (local.config?.atualizadoEm ?? 0) ? remoto.config : local.config,
    clientes: mesclarLista(local.clientes, remoto.clientes ?? []),
    lancamentos: mesclarLista(local.lancamentos, remoto.lancamentos ?? []),
  };
}

/** Só o que mudou desde a última sincronização (para enviar menos dados). */
export function alteradosDesde(d, t) {
  return {
    clientes: d.clientes.filter((r) => r.atualizadoEm > t),
    lancamentos: d.lancamentos.filter((r) => r.atualizadoEm > t),
    ...(d.config.atualizadoEm > t ? { config: d.config } : {}),
  };
}

/**
 * Para desfazer sem quebrar a sincronização, não voltamos a uma "foto" antiga:
 * geramos novas versões dos registros (o novo vira removido; o alterado volta ao que era).
 */
export function registrosDesfazer(antes, depois, agora = Date.now()) {
  const patch = (listaAntes, listaDepois) => {
    const mapa = new Map(listaAntes.map((r) => [r.id, r]));
    const out = [];
    for (const r of listaDepois) {
      const a = mapa.get(r.id);
      if (!a) out.push({ ...r, removido: true, atualizadoEm: agora });
      else if (a.atualizadoEm !== r.atualizadoEm) out.push({ ...a, atualizadoEm: agora });
    }
    return out;
  };
  return {
    clientes: patch(antes.clientes, depois.clientes),
    lancamentos: patch(antes.lancamentos, depois.lancamentos),
    config: antes.config.atualizadoEm !== depois.config.atualizadoEm ? { ...antes.config, atualizadoEm: agora } : null,
  };
}

export function aplicarPatch(d, p) {
  return {
    ...d,
    config: p.config ?? d.config,
    clientes: mesclarLista(d.clientes, p.clientes),
    lancamentos: mesclarLista(d.lancamentos, p.lancamentos),
  };
}

/** Marca tudo como removido (para "Apagar tudo" sincronizar com o servidor). */
export function removerTudo(d, agora = Date.now()) {
  const rm = (r) => (r.removido ? r : { ...r, removido: true, atualizadoEm: agora });
  return { ...d, clientes: d.clientes.map(rm), lancamentos: d.lancamentos.map(rm) };
}

export function dadosExemplo(d, agora = Date.now()) {
  const pessoas = [
    ['Dona Maria', '85988887777', [[40, 'fiado', 2350, 'Arroz, feijão'], [33, 'fiado', 1200, 'Pão e leite'], [20, 'pagamento', 1500]]],
    ['Seu Zé da Oficina', '', [[12, 'fiado', 4500, 'Botijão (parte)'], [5, 'fiado', 890, 'Café']]],
    ['Carla', '85999990000', [[9, 'fiado', 1800, 'Frios'], [3, 'pagamento', 1800]]],
    ['Pedrinho', '', [[2, 'fiado', 650, 'Refrigerante'], [0, 'fiado', 300, 'Bombom']]],
    ['Tia Lúcia', '85977776666', [[35, 'fiado', 6000, 'Compras do mês'], [6, 'pagamento', 2000]]],
  ];
  const base = removerTudo(d, agora);
  const clientes = [];
  const lancamentos = [];
  for (const [nome, telefone, lancs] of pessoas) {
    const c = { id: novoId(), nome, telefone, criadoEm: agora - 45 * DIA, atualizadoEm: agora };
    clientes.push(c);
    for (const [dias, tipo, valor, descricao = ''] of lancs) {
      lancamentos.push({ id: novoId(), clienteId: c.id, tipo, valor, descricao, data: agora - dias * DIA - 3600000, atualizadoEm: agora });
    }
  }
  for (const dias of [0, 0, 1, 1, 2, 3, 3, 5, 6, 6, 8, 9, 12, 13, 15, 19, 22, 26, 29, 33, 36, 40]) {
    const valor = 800 + Math.round(((dias * 7919 + lancamentos.length * 104729) % 6200) / 50) * 50; // múltiplos de R$ 0,50
    lancamentos.push({
      id: novoId(), clienteId: '', tipo: 'avista', valor, descricao: '',
      data: agora - dias * DIA - 7200000 - (lancamentos.length % 5) * 900000, atualizadoEm: agora,
    });
  }
  return {
    ...base,
    config: { ...base.config, loja: 'Mercearia Exemplo', atualizadoEm: agora },
    clientes: [...base.clientes, ...clientes],
    lancamentos: [...base.lancamentos, ...lancamentos],
  };
}
