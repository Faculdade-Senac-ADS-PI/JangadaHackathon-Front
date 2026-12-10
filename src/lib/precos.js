import { normal, capitaliza, parseValor, fmt } from './formato.js';

// ---------- Tabela de preços: planilha e soma dos produtos falados ----------

/** "sabão em pó" -> "Sabão em pó" (só a primeira letra, como se escreve nome de produto). */
const primeiraMaiuscula = (s) => { const t = s.trim().replace(/\s+/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };

/** "Arroz 5 kg" ou só "Bombom" (sem variante). */
export const rotuloProduto = (p) => (p.variante ? `${p.nome} ${p.variante}` : p.nome);

const CABECALHOS = {
  nome: ['nome', 'produto', 'produtos', 'item', 'descricao', 'mercadoria'],
  variante: ['variante', 'tamanho', 'peso', 'unidade', 'medida', 'embalagem', 'marca', 'tipo', 'volume'],
  preco: ['preco', 'valor', 'preco (r$)', 'valor (r$)', 'preco r$', 'r$', 'preco de venda', 'venda'],
};

/** Qual caractere separa as colunas: tab (copiado do Excel/Google Planilhas), ponto e vírgula ou vírgula. */
function separadorDe(linhas) {
  const amostra = linhas.slice(0, 20).join('\n');
  if (amostra.includes('\t')) return '\t';
  const pv = (amostra.match(/;/g) || []).length;
  return pv > 0 ? ';' : ',';
}

/** Divide uma linha de CSV respeitando aspas ("Arroz, tipo 1";6,50). */
function colunas(linha, sep) {
  const out = [];
  let atual = '';
  let aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (c === '"') {
      if (aspas && linha[i + 1] === '"') { atual += '"'; i++; } else aspas = !aspas;
    } else if (c === sep && !aspas) { out.push(atual); atual = ''; } else atual += c;
  }
  out.push(atual);
  return out.map((s) => s.trim());
}

const pareceValor = (s) => /\d/.test(s) && /^\s*(r\$)?\s*[\d.,]+\s*$/i.test(s);

/** Com vírgula como separador, "6,50" vira duas colunas: junta de volta ("Arroz,1 kg,6,50"). */
function juntarCentavos(cols, sep) {
  if (sep !== ',' || cols.length < 2) return cols;
  const ult = cols[cols.length - 1];
  const pen = cols[cols.length - 2];
  if (/^\d{2}$/.test(ult) && /^(r\$)?\s*\d+$/i.test(pen)) return [...cols.slice(0, -2), `${pen},${ult}`];
  return cols;
}

/**
 * Lê o texto de uma planilha (CSV, ou linhas coladas do Excel / Google Planilhas).
 * Aceita cabeçalho (nome, variante, preço) em qualquer ordem, ou sem cabeçalho:
 * "Arroz;6,50" ou "Arroz;5 kg;28,00". Devolve os itens (preço em centavos) e as linhas que não deu para ler.
 */
export function lerPlanilha(texto) {
  const linhas = String(texto).replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!linhas.length) return { itens: [], ignoradas: [] };
  const sep = separadorDe(linhas);

  let indice = null; // { nome, variante, preco } -> número da coluna
  const primeira = colunas(linhas[0], sep).map(normal);
  const achar = (nomes) => primeira.findIndex((c) => nomes.includes(c));
  if (achar(CABECALHOS.nome) >= 0 && achar(CABECALHOS.preco) >= 0) {
    indice = { nome: achar(CABECALHOS.nome), variante: achar(CABECALHOS.variante), preco: achar(CABECALHOS.preco) };
  }

  const itens = [];
  const ignoradas = [];
  linhas.slice(indice ? 1 : 0).forEach((linha) => {
    const cols = juntarCentavos(colunas(linha, sep), sep);
    let nome; let variante = ''; let precoTxt;
    if (indice) {
      nome = cols[indice.nome];
      variante = indice.variante >= 0 ? cols[indice.variante] ?? '' : '';
      precoTxt = cols[indice.preco];
    } else {
      // sem cabeçalho: o preço é a última coluna com número; o nome é a primeira; o meio é a variante
      const cheias = cols.filter(Boolean);
      const iPreco = cheias.map(pareceValor).lastIndexOf(true);
      if (iPreco > 0) {
        nome = cheias[0];
        variante = cheias.slice(1, iPreco).join(' ');
        precoTxt = cheias[iPreco];
      }
    }
    const preco = parseValor(precoTxt ?? '');
    if (!nome || !(preco > 0)) {
      // linha de título ("Tabela de preços") ou em branco: pula sem reclamar quando não tem número nenhum
      if (/\d/.test(linha)) ignoradas.push(linha.trim());
      return;
    }
    itens.push({ nome: primeiraMaiuscula(nome).slice(0, 60), variante: variante.trim().slice(0, 30), preco });
  });
  return { itens, ignoradas };
}

/** CSV de exemplo para o dono baixar e preencher. */
export const MODELO_PLANILHA = 'nome;variante;preco\nArroz;1 kg;6,50\nArroz;5 kg;28,00\nLeite;1 L;5,50\nPão francês;unidade;0,80\n';

// ---------- Fala: "Maria, 2 arroz de 5 quilos e 1 leite" ----------

const NUMEROS = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  onze: 11, doze: 12, meia: 6, meio: 0.5,
};

/** Unidades faladas -> como costumam estar escritas na tabela ("5 quilos" -> "5kg"). */
function compactar(s) {
  return normal(s)
    .replace(/\b(\d+)\s*(quilos?|kilos?|kgs?)\b/g, '$1kg')
    .replace(/\b(\d+)\s*(litros?|lts?)\b/g, '$1l')
    .replace(/\b(\d+)\s*(gramas?|gr)\b/g, '$1g')
    .replace(/\b(\d+)\s*(mls?|mililitros?)\b/g, '$1ml')
    .replace(/[^a-z0-9]/g, '');
}

const semPlural = (s) => s.replace(/(oes|aes)$/, 'ao').replace(/s$/, '');

/** Produtos cujo nome aparece no começo do trecho ("arroz de 5 quilos" -> todas as variantes de Arroz). */
function candidatos(trecho, produtos) {
  const t = ' ' + normal(trecho).replace(/[^a-z0-9 ]/g, ' ') + ' ';
  const tSingular = ' ' + t.trim().split(/\s+/).map(semPlural).join(' ') + ' '; // "paes" -> "pao"
  const porNome = new Map();
  for (const p of produtos) {
    const n = normal(p.nome);
    const palavras = n.split(/\s+/);
    // aceita "arroz", "arrozes", "paes" para "pão", "ovo" para "ovos" e só a primeira palavra ("pão" para "Pão francês")
    const formas = new Set([n, semPlural(n), n + 's', palavras[0], semPlural(palavras[0])]);
    const achou = [...formas].some((f) => f.length >= 3 && (t.includes(' ' + f + ' ') || tSingular.includes(' ' + semPlural(f) + ' ')));
    if (achou) {
      const peso = n.length + (t.includes(' ' + n + ' ') ? 100 : 0); // nome completo ganha de nome parcial
      if (!porNome.has(n) || porNome.get(n).peso < peso) porNome.set(n, { peso, lista: [] });
      porNome.get(n).lista.push(p);
    }
  }
  if (!porNome.size) return [];
  const melhor = Math.max(...[...porNome.values()].map((x) => x.peso));
  return [...porNome.values()].filter((x) => x.peso === melhor).flatMap((x) => x.lista);
}

/** Entre as variantes, fica com a que a pessoa falou ("5 quilos" -> "5 kg"). */
function escolherVariante(trecho, lista) {
  if (lista.length <= 1) return lista;
  const c = compactar(trecho);
  const falou = lista.filter((p) => p.variante && c.includes(compactar(p.variante)));
  return falou.length ? falou : lista;
}

/**
 * Lê um trecho de produtos ("2 arroz de 5 quilos e 1 leite") contra a tabela de preços.
 * Cada item vem com a quantidade e o produto; se o produto tiver várias variantes e a pessoa não disse qual,
 * vem em "opcoes" para ela escolher. O que não está na tabela volta em "naoAchados".
 */
export function lerItens(texto, produtos) {
  const itens = [];
  const naoAchados = [];
  if (!produtos?.length) return { itens, naoAchados: texto?.trim() ? [texto.trim()] : [] };
  const partes = String(texto).split(/\s*(?:,|;|\+|\be\b|\bmais\b|\bcom\b)\s*/i).map((s) => s.trim()).filter(Boolean);
  for (const parte of partes) {
    const n = normal(parte);
    const mq = n.match(/^(\d+(?:[.,]\d+)?|[a-z]+)\s+(.*)$/);
    let qtd = 1;
    let resto = parte;
    if (mq) {
      const num = /^\d/.test(mq[1]) ? Number(mq[1].replace(',', '.')) : NUMEROS[mq[1]];
      if (num > 0 && !/^(kg|g|l|ml|quilos?|litros?|gramas?)\b/.test(mq[2])) { qtd = num; resto = parte.slice(parte.length - mq[2].length); }
    }
    const lista = escolherVariante(resto, candidatos(resto, produtos));
    if (lista.length === 1) itens.push({ qtd, produto: lista[0] });
    else if (lista.length > 1) itens.push({ qtd, produto: null, opcoes: lista, termo: capitaliza(lista[0].nome) });
    else naoAchados.push(parte);
  }
  return { itens, naoAchados };
}

/**
 * Fala inteira: "Maria, 2 arroz e 1 leite". O nome é o que vem antes do primeiro produto (ou da vírgula).
 * Devolve null se nenhum produto da tabela foi falado (aí vale a leitura antiga, com valor em reais).
 */
export function interpretarCompra(fala, produtos) {
  if (!produtos?.length) return null;
  if (/\b(reais|real|conto|contos|pila)\b/i.test(normal(fala))) return null; // falou o valor: respeita
  const virgula = fala.indexOf(',');
  let nome = '';
  let resto = fala;
  if (virgula > 0) {
    nome = fala.slice(0, virgula);
    resto = fala.slice(virgula + 1);
  } else {
    // sem vírgula: as palavras antes da primeira quantidade ou do primeiro produto são o nome
    const palavras = fala.trim().split(/\s+/);
    let corte = palavras.length;
    for (let i = 0; i < palavras.length; i++) {
      const w = normal(palavras[i]);
      if (/^\d/.test(w) || NUMEROS[w] || candidatos(palavras.slice(i).join(' '), produtos).length && candidatos(palavras[i], produtos).length) { corte = i; break; }
    }
    nome = palavras.slice(0, corte).join(' ');
    resto = palavras.slice(corte).join(' ');
  }
  nome = nome.replace(/^\s*((anota|anotar|fiado|pra|pro|para)\s+)+/i, '').replace(/\s+(levou|pegou|deve|comprou)\s*$/i, '').trim();
  resto = resto.replace(/^\s*(levou|pegou|comprou)\s+/i, '');
  const { itens, naoAchados } = lerItens(resto, produtos);
  if (!itens.length) return null;
  return { nome: nome ? capitaliza(nome) : '', itens, naoAchados };
}

/** Soma dos itens já escolhidos (os que ainda esperam a variante não entram). */
export const totalItens = (itens) => itens.reduce((s, i) => s + (i.produto ? Math.round(i.produto.preco * i.qtd) : 0), 0);

const qtdTexto = (q) => (Number.isInteger(q) ? String(q) : String(q).replace('.', ','));

/** Texto que vai na descrição do lançamento: "2x Arroz 5 kg, Leite 1 L". */
export function descreverItens(itens, extras = []) {
  const partes = itens.filter((i) => i.produto).map((i) => (i.qtd === 1 ? '' : `${qtdTexto(i.qtd)}x `) + rotuloProduto(i.produto));
  return [...partes, ...extras].join(', ').slice(0, 100);
}

export const linhaItem = (i) => `${qtdTexto(i.qtd)} × ${rotuloProduto(i.produto)} = ${fmt(Math.round(i.produto.preco * i.qtd))}`;
