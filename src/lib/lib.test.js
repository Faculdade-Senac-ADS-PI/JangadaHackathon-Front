import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseValor } from './formato.js';
import { interpretarFala } from './voz.js';
import { comoChamar, telefoneWhats } from './whatsapp.js';
import { dadosExemplo } from './exemplo.js';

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

test('dados de exemplo: à vista não tem cliente e tudo cabe nos últimos 45 dias', () => {
  const agora = new Date(2026, 11, 8, 15).getTime();
  const ex = dadosExemplo(agora);
  assert.equal(ex.clientes.length, 5);
  const avista = ex.lancamentos.filter((l) => l.tipo === 'avista');
  assert.ok(avista.length > 10);
  assert.ok(avista.every((l) => l.clienteId === ''));
  const ids = new Set(ex.clientes.map((c) => c.id));
  assert.ok(ex.lancamentos.filter((l) => l.tipo !== 'avista').every((l) => ids.has(l.clienteId)));
  assert.ok(ex.lancamentos.every((l) => l.valor > 0 && l.data <= agora && l.data > agora - 45 * 86400000));
});
