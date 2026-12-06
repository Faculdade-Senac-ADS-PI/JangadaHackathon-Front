import { useEffect, useState } from 'react';

/** Roteamento simples por hash: '', '#c/<id>', '#resumo', '#config'. Mantém o botão voltar do Android funcionando. */
function lerRota() {
  const h = window.location.hash.slice(1);
  if (h.startsWith('c/')) return { tela: 'cliente', id: h.slice(2) };
  if (h === 'resumo' || h === 'config') return { tela: h };
  return { tela: 'inicio' };
}

export function useRota() {
  const [rota, setRota] = useState(lerRota);
  useEffect(() => {
    const ouvir = () => setRota(lerRota());
    window.addEventListener('hashchange', ouvir);
    return () => window.removeEventListener('hashchange', ouvir);
  }, []);
  return rota;
}

export const ir = (hash) => { window.location.hash = hash; };
export const voltar = () => (window.history.length > 1 ? window.history.back() : ir(''));
