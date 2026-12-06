import { normal, capitaliza, parseValor } from './formato.js';

const NUMEROS = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17,
  dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70,
  oitenta: 80, noventa: 90, cem: 100,
};

/** "Maria, 15 reais, pão e leite" -> { nome, valor (centavos), descricao } */
export function interpretarFala(texto) {
  const original = texto.trim();
  let t = ' ' + normal(texto).replace(/r\$\s*/g, '') + ' ';
  t = t.replace(/\b[a-z]+\b/g, (w) => (NUMEROS[w] !== undefined ? String(NUMEROS[w]) : w));
  t = t.replace(/\b([2-9]0|100) e ([1-9])\b/g, (m, a, b) => String(Number(a) + Number(b)));

  const m = t.match(/(\d+(?:[.,]\d{1,2})?)\s*(reais|real|conto|contos|pila)?(?:\s*e\s*(\d{1,2})\s*(?:centavos)?)?/);
  if (!m) return { nome: capitaliza(original), valor: NaN, descricao: '' };

  let valor = parseValor(m[1]);
  if (m[3]) valor += Number(m[3]);

  const nomeBruto = t.slice(0, m.index).replace(/[,.;]/g, ' ').trim()
    .replace(/^((anota|anotar|fiado|pra|pro|para|a|o|no|na)\s+)+/, '')
    .replace(/(\s+(deve|levou|ficou|fiado))+$/, '').trim();
  const descBruta = t.slice(m.index + m[0].length).replace(/^[\s,.;]*(de|em|com)?\s*/, '').replace(/[,.;\s]+$/, '').trim();

  // recupera acentos do texto original quando possível
  const acharOriginal = (trecho) => {
    if (!trecho) return '';
    const i = normal(original).indexOf(trecho);
    return i >= 0 ? original.slice(i, i + trecho.length) : trecho;
  };
  return { nome: capitaliza(acharOriginal(nomeBruto)), valor, descricao: acharOriginal(descBruta) };
}
