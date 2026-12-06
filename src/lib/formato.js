export const DIA = 86400000;

export const fmt = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const fmtData = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
export const fmtHora = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** minúsculas e sem acento, para comparar nomes */
export const normal = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
export const capitaliza = (s) => s.trim().replace(/\s+/g, ' ').replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase());

/** "15", "15,50", "1.234,56", "R$ 7" -> centavos (inteiro). NaN se inválido. */
export function parseValor(txt) {
  let s = String(txt).replace(/[^\d,.]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}
export const valorParaCampo = (c) => (c / 100).toFixed(2).replace('.', ',');

export const diasDesde = (t, agora = Date.now()) => Math.floor((agora - t) / DIA);
export function quandoTexto(t) {
  const d = diasDesde(t);
  if (d <= 0) return 'hoje';
  if (d === 1) return 'ontem';
  return `há ${d} dias`;
}

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
