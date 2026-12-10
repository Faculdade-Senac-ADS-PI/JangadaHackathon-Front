import Icone from './Icone.jsx';
import BotaoTema from './BotaoTema.jsx';

const ABAS = [
  { tela: 'inicio', rota: '', icone: 'casa', texto: 'Visão geral' },
  { tela: 'agenda', rota: 'agenda', icone: 'agenda', texto: 'Agenda' },
  { tela: 'precos', rota: 'precos', icone: 'etiqueta', texto: 'Preços' },
  { tela: 'config', rota: 'config', icone: 'engrenagem', texto: 'Ajustes' },
];

/** Menu lateral do computador: marca, quatro lugares e troca de tema. */
export default function BarraLateral({ atual, loja, tema }) {
  return (
    <aside className="lateral">
      <div className="lateral-marca">
        <img src="/icon.svg" alt="" width="44" height="44" />
        <div>
          <strong>Caderneta</strong>
          <small>{loja || 'Fiado sem caderno'}</small>
        </div>
      </div>
      <nav aria-label="Menu principal">
        {ABAS.map((a) => (
          <a key={a.tela} href={'#' + a.rota} aria-current={atual === a.tela || (atual === 'cliente' && a.tela === 'inicio') ? 'page' : undefined}>
            <Icone nome={a.icone} />{a.texto}
          </a>
        ))}
      </nav>
      <div className="lateral-rodape">
        <BotaoTema tema={tema.tema} alternar={tema.alternar} className="icone-btn btn-tema-lateral" />
      </div>
    </aside>
  );
}
