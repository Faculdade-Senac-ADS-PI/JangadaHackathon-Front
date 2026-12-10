import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerPlanilha, lerItens, interpretarCompra, totalItens, descreverItens } from './precos.js';

const TABELA = [
  { id: 'a1', nome: 'Arroz', variante: '1 kg', preco: 650 },
  { id: 'a5', nome: 'Arroz', variante: '5 kg', preco: 2800 },
  { id: 'l', nome: 'Leite', variante: '1 L', preco: 550 },
  { id: 'p', nome: 'Pão francês', variante: 'unidade', preco: 80 },
  { id: 'b', nome: 'Bombom', variante: '', preco: 150 },
  { id: 'o', nome: 'Ovos', variante: 'dúzia', preco: 1100 },
];

test('lerPlanilha entende CSV com cabeçalho em qualquer ordem', () => {
  const r = lerPlanilha('Preço;Produto;Tamanho\n6,50;arroz;1 kg\n"28,00";Arroz;5 kg\n');
  assert.deepEqual(r.itens, [
    { nome: 'Arroz', variante: '1 kg', preco: 650 },
    { nome: 'Arroz', variante: '5 kg', preco: 2800 },
  ]);
});

test('lerPlanilha entende linhas coladas do Excel, sem cabeçalho', () => {
  assert.equal(lerPlanilha('sabão em pó;14,50').itens[0].nome, 'Sabão em pó');
  const r = lerPlanilha('Tabela da mercearia\nArroz\t5 kg\tR$ 28,00\nBombom\t1,50\nlinha estranha 12\n');
  assert.deepEqual(r.itens, [
    { nome: 'Arroz', variante: '5 kg', preco: 2800 },
    { nome: 'Bombom', variante: '', preco: 150 },
  ]);
  assert.deepEqual(r.ignoradas, ['linha estranha 12']);
});

test('lerPlanilha com vírgula separando colunas junta os centavos', () => {
  const r = lerPlanilha('nome,variante,preco\nLeite,1 L,5,50\nCafé,,12.90\n');
  assert.deepEqual(r.itens, [
    { nome: 'Leite', variante: '1 L', preco: 550 },
    { nome: 'Café', variante: '', preco: 1290 },
  ]);
});

test('lerItens soma quantidades e escolhe a variante falada', () => {
  const r = lerItens('2 arroz de 5 quilos e um leite, 3 pães', TABELA);
  assert.deepEqual(r.itens.map((i) => [i.qtd, i.produto?.id]), [[2, 'a5'], [1, 'l'], [3, 'p']]);
  assert.equal(totalItens(r.itens), 2 * 2800 + 550 + 3 * 80);
  assert.equal(descreverItens(r.itens), '2x Arroz 5 kg, Leite 1 L, 3x Pão francês unidade');
});

test('lerItens pergunta a variante quando não foi dita e separa o que não está na tabela', () => {
  const r = lerItens('arroz, bombom e sabão', TABELA);
  assert.equal(r.itens[0].produto, null);
  assert.deepEqual(r.itens[0].opcoes.map((p) => p.id), ['a1', 'a5']);
  assert.equal(r.itens[1].produto.id, 'b');
  assert.deepEqual(r.naoAchados, ['sabão']);
  assert.equal(totalItens(r.itens), 150); // o arroz só entra depois de escolher
});

test('interpretarCompra separa o nome dos produtos', () => {
  const a = interpretarCompra('Maria, 2 arroz de 1 quilo e 1 leite', TABELA);
  assert.equal(a.nome, 'Maria');
  assert.equal(totalItens(a.itens), 2 * 650 + 550);
  const b = interpretarCompra('anota pro Seu Zé dois ovos', TABELA);
  assert.equal(b.nome, 'Seu Zé');
  assert.equal(b.itens[0].produto.id, 'o');
  assert.equal(b.itens[0].qtd, 2);
  // falou o valor em reais ou nada da tabela: fica com a leitura antiga
  assert.equal(interpretarCompra('Maria, 15 reais, pão', TABELA), null);
  assert.equal(interpretarCompra('Maria, 2 sabões', TABELA), null);
});
