import { useEffect, useState } from 'react';

/** Roteamento simples por hash: '', '#c/<id>', '#agenda', '#precos', '#config'. Mantém o botão voltar do Android funcionando. */
function lerRota() {
  const h = window.location.hash.slice(1);
  if (h.startsWith('c/')) return { tela: 'cliente', id: h.slice(2) };
  if (h === 'agenda' || h === 'resumo') return { tela: 'agenda' };
  if (h === 'config') return { tela: 'config' };
  if (h === 'precos') return { tela: 'precos' };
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
