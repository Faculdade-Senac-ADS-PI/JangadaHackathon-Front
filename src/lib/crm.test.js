import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faixaDe, funil, kpis, atividadeRecente, vendasPorDia, totaisDeHoje, inicioDia } from './crm.js';
import { DIA } from './formato.js';

const AGORA = new Date(2026, 11, 8, 15, 0, 0).getTime();
const HOJE = inicioDia(AGORA);

const cliente = (id, saldo, diasDevendo) => ({ id, nome: id, saldo, desde: saldo > 0 ? AGORA - diasDevendo * DIA : null, ultimo: 0 });
const lista = [cliente('Maria', 2050, 40), cliente('Lucia', 4000, 35), cliente('Ze', 5390, 12), cliente('Pedro', 950, 2), cliente('Carla', 0, 0)];

const linha = (id, tipo, valor, nome, data) => ({ id, tipo, valor, nome, descricao: '', data, clienteId: nome ? 'x' : '' });
const dia = (ms, vendido, entrou, lancs = []) => ({ dia: ms, avista: 0, fiado: 0, recebido: 0, vendido, entrou, faltaFiado: 0, lancs });
const dados = {
  mes: {
    dias: [
      dia(HOJE, 11250, 10950, [linha('a', 'avista', 10950, '', HOJE + 3600000), linha('b', 'fiado', 300, 'Pedro', HOJE + 7200000)]),
      dia(HOJE - DIA, 6200, 6200, [linha('c', 'avista', 6200, '', HOJE - DIA + 3600000)]),
    ],
  },
  mesAnterior: { dias: [dia(HOJE - 10 * DIA, 8350, 8350, [linha('d', 'avista', 8350, '', HOJE - 10 * DIA + 3600000)])] },
};

test('faixaDe: pela idade do fiado em aberto', () => {
  assert.equal(faixaDe({ saldo: 0 }, AGORA), 'quitado');
  assert.equal(faixaDe({ saldo: -100 }, AGORA), 'quitado');
  assert.equal(faixaDe({ saldo: 500, desde: AGORA - 3 * DIA }, AGORA), 'recente');
  assert.equal(faixaDe({ saldo: 500, desde: AGORA - 20 * DIA }, AGORA), 'atencao');
  assert.equal(faixaDe({ saldo: 500, desde: AGORA - 40 * DIA }, AGORA), 'atrasado');
});

test('funil: soma das faixas bate com o total a receber e com o número de clientes', () => {
  const f = funil(lista, AGORA);
  const k = kpis(lista, dados, AGORA);
  assert.equal(f.reduce((s, x) => s + x.qtd, 0), lista.length);
  assert.equal(f.reduce((s, x) => s + x.total, 0), k.aReceber);
  assert.equal(f.find((x) => x.id === 'atrasado').qtd, k.atrasados);
});

test('kpis: devedores, atrasados e totais de hoje', () => {
  const k = kpis(lista, dados, AGORA);
  assert.equal(k.clientes, 5);
  assert.equal(k.devedores, 4); // Carla não deve
  assert.equal(k.atrasados, 2); // Maria e Lucia
  assert.equal(k.aReceber, 2050 + 4000 + 5390 + 950);
  assert.equal(k.hoje.vendido, 11250);
  assert.equal(k.hoje.entrou, 10950);
});

test('totaisDeHoje: zeros quando não houve movimento hoje', () => {
  const t = totaisDeHoje({ mes: { dias: [] }, mesAnterior: { dias: [] } }, AGORA);
  assert.deepEqual(t, { avista: 0, fiado: 0, recebido: 0, vendido: 0, entrou: 0 });
});

test('atividadeRecente: junta os dois meses, do mais novo ao mais antigo, com nome do cliente', () => {
  const a = atividadeRecente(dados, 10);
  assert.deepEqual(a.map((x) => x.id), ['b', 'a', 'c', 'd']);
  assert.equal(a[0].nome, 'Pedro');
  assert.equal(a[1].nome, '');
  assert.equal(atividadeRecente(dados, 2).length, 2);
});

test('vendasPorDia: 14 dias terminando hoje, usando os dois meses', () => {
  const v = vendasPorDia(dados, 14, AGORA);
  assert.equal(v.length, 14);
  assert.equal(v[13].dia, HOJE);
  assert.equal(v[13].vendido, 11250);
  assert.equal(v[12].vendido, 6200);
  assert.equal(v[3].vendido, 8350); // 10 dias atrás
  assert.equal(v.reduce((s, x) => s + x.vendido, 0), 11250 + 6200 + 8350);
});
