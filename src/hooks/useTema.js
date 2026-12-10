import { useCallback, useEffect, useState } from 'react';

const CHAVE = 'caderneta.tema';
const COR_TOPO = { claro: '#e8f6ff', escuro: '#000000' };

/** Tema salvo; se nunca escolheu, segue o do aparelho. */
function inicial() {
  const salvo = localStorage.getItem(CHAVE);
  if (salvo === 'claro' || salvo === 'escuro') return salvo;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
}

export function useTema() {
  const [tema, setTema] = useState(inicial);

  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_TOPO[tema]);
  }, [tema]);

  const alternar = useCallback(() => {
    setTema((t) => {
      const novo = t === 'escuro' ? 'claro' : 'escuro';
      localStorage.setItem(CHAVE, novo);
      return novo;
    });
  }, []);

  return { tema, alternar };
}
