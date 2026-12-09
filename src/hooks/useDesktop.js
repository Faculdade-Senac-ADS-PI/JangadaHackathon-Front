import { useEffect, useState } from 'react';

const CONSULTA = '(min-width: 1024px)';

/** true em tela larga (computador): a home e a navegação mudam de layout. */
export function useDesktop() {
  const [desktop, setDesktop] = useState(() => window.matchMedia(CONSULTA).matches);
  useEffect(() => {
    const m = window.matchMedia(CONSULTA);
    const ouvir = () => setDesktop(m.matches);
    m.addEventListener('change', ouvir);
    return () => m.removeEventListener('change', ouvir);
  }, []);
  return desktop;
}
