import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseValor } from './formato.js';
import { interpretarFala } from './voz.js';
import { comoChamar, telefoneWhats } from './whatsapp.js';
import {
  estadoVazio, situacao, resumoMes, resumoDia, atrasados, mesclar, registrosDesfazer, aplicarPatch, dadosExemplo, clientesComSituacao,
} from './dominio.js';

const DIA = 86400000;

test('parseValor entende formatos brasileiros', () => {
  assert.equal(parseValor('15'), 1500);
  assert.equal(parseValor('15,50'), 1550);
  assert.equal(parseValor('1.234,56'), 123456);
  assert.equal(parseValor('R$ 7'), 700);
  assert.ok(Number.isNaN(parseValor('abc')));
});

test('interpretarFala separa nome, valor e descrição', () => {
  assert.deepEqual(interpretarFala('Maria, 15 reais, pão e leite'), { nome: 'Maria', valor: 1500, descricao: 'pão e leite' });
  assert.deepEqual(interpretarFala('anota pro Seu Zé vinte e cinco reais de café'), { nome: 'Seu Zé', valor: 2500, descricao: 'café' });
  assert.equal(interpretarFala('Carla quinze reais e cinquenta frios').valor, 1550);
  assert.equal(interpretarFala('João 12,50 refrigerante').valor, 1250);
});

test('WhatsApp: saudação e telefone', () => {
  assert.equal(comoChamar('Tia Lúcia Andrade'), 'Tia Lúcia');
  assert.equal(comoChamar('Carla Souza'), 'Carla');
  assert.equal(telefoneWhats('(85) 98888-7777'), '5585988887777');
});

const base = () => {
  const d = estadoVazio();
  d.clientes = [{ id: 'c', nome: 'Maria', telefone: '', criadoEm: 1, atualizadoEm: 1 }];
  return d;
};

test('situacao abate pagamentos dos fiados mais antigos (FIFO)', () => {
  const d = base();
  d.lancamentos = [
    { id: '1', clienteId: 'c', tipo: 'fiado', valor: 1000, data: 10 * DIA, atualizadoEm: 1 },
    { id: '2', clienteId: 'c', tipo: 'fiado', valor: 500, data: 20 * DIA, atualizadoEm: 1 },
    { id: '3', clienteId: 'c', tipo: 'pagamento', valor: 1000, data: 25 * DIA, atualizadoEm: 1 },
    { id: '4', clienteId: 'c', tipo: 'fiado', valor: 999, data: 26 * DIA, atualizadoEm: 1, removido: true },
  ];
  const s = situacao(d, 'c');
  assert.equal(s.saldo, 500);
  assert.equal(s.desde, 20 * DIA);
  assert.equal(s.prazos[0].dias, 15);
  assert.deepEqual(s.falta, { 1: 0, 2: 500 }); // fiado 1 quitado, fiado 2 intacto
});

test('pagamento parcial desconta do fiado e aparece na Agenda', () => {
  const t = (dia, h = 10) => new Date(2026, 11, dia, h).getTime();
  const d = base();
  d.lancamentos = [
    { id: 'f1', clienteId: 'c', tipo: 'fiado', valor: 10000, data: t(7, 9), atualizadoEm: 1 },
    { id: 'f2', clienteId: 'c', tipo: 'fiado', valor: 300, data: t(7, 10), atualizadoEm: 1 },
    { id: 'p1', clienteId: 'c', tipo: 'pagamento', valor: 5000, data: t(7, 11), atualizadoEm: 1 },
  ];
  assert.deepEqual(situacao(d, 'c').falta, { f1: 5000, f2: 300 });
  const dia = resumoMes(d, 2026, 11).dias[0];
  assert.equal(dia.fiado, 10300);
  assert.equal(dia.faltaFiado, 5300);
  assert.equal(dia.lancs.find((l) => l.id === 'f1').falta, 5000);
});

test('dados de exemplo: à vista não entra no saldo dos clientes', () => {
  const agora = Date.now();
  const d = dadosExemplo(estadoVazio(), agora);
  const total = clientesComSituacao(d).filter((c) => c.saldo > 0).reduce((s, c) => s + c.saldo, 0);
  assert.equal(total, 12390);
  assert.ok(d.lancamentos.some((l) => l.tipo === 'avista'));
  assert.deepEqual(atrasados(d, agora).map((c) => c.nome), ['Dona Maria', 'Tia Lúcia']);
});

test('resumoMes soma à vista, fiado e recebido do mês e agrupa por dia', () => {
  const t = (dia, h = 10) => new Date(2026, 11, dia, h).getTime(); // dezembro/2026
  const d = base();
  const L = (id, tipo, valor, data, clienteId = 'c') => ({ id, clienteId, tipo, valor, data, atualizadoEm: 1 });
  d.lancamentos = [
    L('nov', 'fiado', 4000, new Date(2026, 10, 20).getTime()), // novembro: em aberto antes do mês
    L('a1', 'avista', 1000, t(3), ''),
    L('a2', 'avista', 500, t(3, 15), ''),
    L('f1', 'fiado', 2000, t(3, 11)),
    L('p1', 'pagamento', 3000, t(5)),
    { ...L('x', 'avista', 999, t(6), ''), removido: true }, // desfeito: não conta
  ];
  const r = resumoMes(d, 2026, 11);
  assert.equal(r.avista, 1500);
  assert.equal(r.fiado, 2000);
  assert.equal(r.recebido, 3000);
  assert.equal(r.vendido, 3500);
  assert.equal(r.entrou, 4500);
  assert.equal(r.aReceber, 3000);                 // 4000 + 2000 - 3000
  assert.equal(r.taxaRecuperacao, 3000 / 6000);   // recebido ÷ (aberto antes + fiado do mês)
  assert.deepEqual(r.dias.map((x) => new Date(x.dia).getDate()), [5, 3]); // dia 6 só tinha removido
  assert.equal(r.dias[1].vendido, 3500);
  assert.equal(r.dias[1].lancs.length, 3);
  assert.equal(resumoMes(d, 2026, 10).fiado, 4000);
  assert.equal(resumoDia(d, t(3, 20)).avista, 1500);
});

test('mesclar: vence a versão mais nova de cada registro', () => {
  const a = base();
  const b = base();
  b.clientes = [{ ...b.clientes[0], nome: 'Maria José', atualizadoEm: 5 }, { id: 'x', nome: 'Novo', criadoEm: 1, atualizadoEm: 1 }];
  const m = mesclar(a, b);
  assert.equal(m.clientes.find((c) => c.id === 'c').nome, 'Maria José');
  assert.equal(m.clientes.length, 2);
  assert.equal(mesclar(b, a).clientes.find((c) => c.id === 'c').nome, 'Maria José');
});

test('desfazer gera tombstone para o que foi criado e restaura o que foi alterado', () => {
  const antes = base();
  const depois = {
    ...antes,
    clientes: [{ ...antes.clientes[0], telefone: '85999990000', atualizadoEm: 2 }],
    lancamentos: [{ id: 'n', clienteId: 'c', tipo: 'fiado', valor: 100, data: 2, atualizadoEm: 2 }],
  };
  const p = registrosDesfazer(antes, depois, 3);
  const volta = aplicarPatch(depois, p);
  assert.equal(volta.lancamentos[0].removido, true);
  assert.equal(volta.clientes[0].telefone, '');
  assert.equal(volta.clientes[0].atualizadoEm, 3);
});
