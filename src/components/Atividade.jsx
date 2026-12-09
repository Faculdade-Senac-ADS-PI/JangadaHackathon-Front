import { fmt, quandoTexto } from '../lib/formato.js';
import Icone from './Icone.jsx';

const TIPOS = {
  fiado: { texto: 'anotou fiado de', icone: 'mais', classe: 'fiado', sinal: '+' },
  pagamento: { texto: 'pagou', icone: 'ok', classe: 'pagamento', sinal: '−' },
  avista: { texto: 'Venda à vista', icone: 'dinheiro', classe: 'avista', sinal: '' },
};

/** Linha do tempo: o que aconteceu por último na caderneta. */
export default function Atividade({ itens }) {
  if (itens.length === 0) return null;
  return (
    <section className="painel atividade" aria-label="Atividade recente">
      <header className="painel-topo"><Icone nome="relogio" /><h2>O que aconteceu</h2></header>
      <ol className="linha-tempo">
        {itens.map((a, i) => {
          const t = TIPOS[a.tipo];
          return (
            <li key={a.id} style={{ '--i': i }}>
              <span className={'marca ' + t.classe}><Icone nome={t.icone} /></span>
              <span className="quem">
                <b>{a.tipo === 'avista' ? t.texto : a.nome}</b>
                <small>{a.tipo === 'avista' ? (a.descricao || quandoTexto(a.data)) : `${t.texto === 'pagou' ? 'pagou' : 'anotou fiado'} · ${quandoTexto(a.data)}`}</small>
              </span>
              <span className={'v num ' + t.classe}>{t.sinal} {fmt(a.valor)}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
