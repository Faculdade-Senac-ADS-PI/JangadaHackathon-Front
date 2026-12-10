import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adaptarCliente, adaptarExtrato, adaptarMes } from './adaptar.js';
import { paraCamel, motivoDe } from './api.js';

test('paraCamel converte snake_case em objetos e listas aninhados', () => {
  const r = paraCamel({ cobrar_hoje: [{ cliente_id: 'a', dias_em_aberto: 3 }], resumo_mes: { a_receber: 10 } });
  assert.deepEqual(r, { cobrarHoje: [{ clienteId: 'a', diasEmAberto: 3 }], resumoMes: { aReceber: 10 } });
});

test('motivoDe: pega a primeira mensagem de validação que o backend devolve', () => {
  assert.equal(motivoDe({ pin: ['O PIN deve ter de 4 a 6 números.'] }), 'O PIN deve ter de 4 a 6 números.');
  assert.equal(motivoDe({ nome: ['Use no máximo 60 caracteres.'], pix: ['Outra'] }), 'Use no máximo 60 caracteres.');
  assert.equal(motivoDe({ detail: 'texto solto' }), 'texto solto');
  assert.equal(motivoDe(undefined), null);
  assert.equal(motivoDe({}), null);
});

test('adaptarCliente: datas em ms, faixa calculada e valores nulos tratados', () => {
  const devendo = adaptarCliente({ id: '1', nome: 'Maria', telefone: null, saldo: 500, desde: new Date(Date.now() - 40 * 86400000).toISOString(), ultimoMovimento: null, criadoEm: '2026-01-01T00:00:00Z' });
  assert.equal(devendo.telefone, '');
  assert.equal(devendo.ultimo, 0);
  assert.equal(typeof devendo.desde, 'number');
  assert.equal(devendo.faixa, 'atrasado');
  const quitado = adaptarCliente({ id: '2', nome: 'Carla', saldo: 0, desde: null, ultimoMovimento: '2026-12-01T10:00:00Z', criadoEm: '2026-01-01T00:00:00Z' });
  assert.equal(quitado.desde, null);
  assert.equal(quitado.faixa, 'quitado');
});

test('adaptarExtrato: mantém a ordem da API e monta o "falta" de cada fiado', () => {
  const e = adaptarExtrato({
    saldo: 4000, desde: '2026-11-03T12:00:00Z',
    lancamentos: [
      { id: 'p', tipo: 'pagamento', valor: 2000, data: '2026-12-02T12:00:00Z' },
      { id: 'f', tipo: 'fiado', valor: 6000, descricao: 'Compras', data: '2026-11-03T12:00:00Z', falta: 4000 },
    ],
  });
  assert.deepEqual(e.lancs.map((l) => l.id), ['p', 'f']);
  assert.deepEqual(e.falta, { f: 4000 });
  assert.equal(e.lancs[1].descricao, 'Compras');
});

test('adaptarMes: mês começa em 0, dias do mais novo ao mais antigo e linhas com nome', () => {
  const m = adaptarMes({
    ano: 2026, mes: 12, avista: 100, fiado: 50, recebido: 20, vendido: 150, entrou: 120, aReceber: 30, taxaRecuperacao: null, diasMedios: 6,
    dias: [
      { dia: '2026-12-01', avista: 100, fiado: 0, recebido: 0, vendido: 100, entrou: 100, faltaFiado: 0, lancamentos: [] },
      { dia: '2026-12-07', avista: 0, fiado: 50, recebido: 20, vendido: 50, entrou: 20, faltaFiado: 30, lancamentos: [
        { id: 'a', clienteId: 'c', clienteNome: 'Maria', tipo: 'fiado', valor: 50, data: '2026-12-07T10:00:00Z', falta: 30 },
        { id: 'b', clienteId: 'c', clienteNome: 'Maria', tipo: 'pagamento', valor: 20, data: '2026-12-07T15:00:00Z' },
      ] },
    ],
  });
  assert.equal(m.mes, 11);
  assert.equal(m.taxaRecuperacao, null);
  assert.deepEqual(m.dias.map((d) => d.dia), [new Date(2026, 11, 7).getTime(), new Date(2026, 11, 1).getTime()]);
  assert.deepEqual(m.dias[0].lancs.map((l) => l.id), ['b', 'a']); // mais recente primeiro
  assert.equal(m.dias[0].lancs[1].nome, 'Maria');
  assert.equal(m.dias[0].lancs[1].falta, 30);
});
