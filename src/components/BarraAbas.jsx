import Icone from './Icone.jsx';

// Barra fixa de baixo: quatro lugares, cada um com ícone e palavra.
const ABAS = [
  { tela: 'inicio', rota: '', icone: 'casa', texto: 'Início' },
  { tela: 'agenda', rota: 'agenda', icone: 'agenda', texto: 'Agenda' },
  { tela: 'precos', rota: 'precos', icone: 'etiqueta', texto: 'Preços' },
  { tela: 'config', rota: 'config', icone: 'engrenagem', texto: 'Ajustes' },
];

export default function BarraAbas({ atual }) {
  return (
    <nav className="barra" aria-label="Menu principal">
      {ABAS.map((a) => (
        <a key={a.tela} href={'#' + a.rota} aria-current={atual === a.tela || (atual === 'cliente' && a.tela === 'inicio') ? 'page' : undefined}>
          <Icone nome={a.icone} />
          {a.texto}
        </a>
      ))}
    </nav>
  );
}
