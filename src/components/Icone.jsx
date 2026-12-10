// Ícones de traço fino (estilo Affinity). Sempre usados junto de uma palavra.
const CAMINHOS = {
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  etiqueta: <><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.5" /></>,
  mais: <path d="M12 5v14M5 12h14" />,
  ok: <path d="M5 13l4 4L19 7" />,
  dinheiro: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>,
  agenda: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  casa: <path d="M4 11l8-7 8 7M6 10v10h12V10" />,
  engrenagem: <><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></>,
  voltar: <path d="M15 5l-7 7 7 7" />,
  proximo: <path d="M9 5l7 7-7 7" />,
  zap: <path d="M13 3L5 14h6l-1 7 8-11h-6z" />,
  conversa: <path d="M4 5h16v11H9l-5 4z" />,
  baixar: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  subir: <path d="M12 20V9M7 13l5-5 5 5M5 4h14" />,
  alerta: <path d="M12 4l9 16H3zM12 10v4M12 17v.5" />,
  estrela: <path d="M12 4l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" />,
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" /></>,
  lua: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  usuarios: <><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c1.8.8 3 2.6 3 5.5" /></>,
  grafico: <path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-8" />,
  relogio: <><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></>,
  funil: <path d="M4 5h16l-6 8v6l-4-2v-4z" />,
  telefone: <path d="M6 4h4l2 5-2.5 1.5a11 11 0 0 0 4.5 4.5L15 12.5l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 4 6a2 2 0 0 1 2-2z" />,
};

export default function Icone({ nome, ...resto }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...resto}>
      {CAMINHOS[nome]}
    </svg>
  );
}
