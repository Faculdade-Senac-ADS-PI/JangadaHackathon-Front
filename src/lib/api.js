// Cliente HTTP do backend Node. Em dev, o Vite redireciona /api para localhost:3001.
const BASE = import.meta.env?.VITE_API_URL ?? '/api';

async function pedir(caminho, opcoes = {}) {
  const r = await fetch(BASE + caminho, {
    ...opcoes,
    headers: { 'Content-Type': 'application/json', ...opcoes.headers },
  });
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) {
    const erro = new Error(corpo.erro || `Erro ${r.status}`);
    erro.status = r.status;
    throw erro;
  }
  return corpo;
}

export const criarLoja = () => pedir('/lojas', { method: 'POST' });
export const lerLoja = (codigo) => pedir(`/lojas/${encodeURIComponent(codigo)}`);
export const sincronizar = (codigo, alteracoes) =>
  pedir(`/lojas/${encodeURIComponent(codigo)}/sync`, { method: 'POST', body: JSON.stringify(alteracoes) });
