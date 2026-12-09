import Icone from './Icone.jsx';

/** Alterna entre tema claro e escuro. Mostra o ícone E a palavra do tema para onde vai trocar. */
export default function BotaoTema({ tema, alternar, className = 'icone-btn' }) {
  const escuro = tema === 'escuro';
  return (
    <button className={className + ' btn-tema'} onClick={alternar} aria-label={escuro ? 'Mudar para tema claro' : 'Mudar para tema escuro'}>
      <Icone nome={escuro ? 'sol' : 'lua'} />
      <span>{escuro ? 'Claro' : 'Escuro'}</span>
    </button>
  );
}
