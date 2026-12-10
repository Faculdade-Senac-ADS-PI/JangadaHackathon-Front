import { fmt } from '../lib/formato.js';
import Icone from './Icone.jsx';

/** Funil de cobrança: quantos clientes em cada faixa. Tocar numa faixa filtra a lista de clientes. */
export default function Funil({ faixas, ativo, onEscolher }) {
  const devedores = faixas.filter((f) => f.id !== 'quitado');
  const totalQtd = devedores.reduce((s, f) => s + f.qtd, 0);

  return (
    <section className="painel funil" aria-label="Funil de cobrança">
      <header className="painel-topo"><Icone nome="funil" /><h2>Como estão as cobranças</h2></header>

      {totalQtd > 0 && (
        <div className="funil-barra" role="img" aria-label={devedores.map((f) => `${f.nome}: ${f.qtd}`).join(', ')}>
          {devedores.filter((f) => f.qtd > 0).map((f) => (
            <span key={f.id} className={'faixa-' + f.id} style={{ flexGrow: f.qtd }} />
          ))}
        </div>
      )}

      <ul className="funil-lista">
        {faixas.map((f) => (
          <li key={f.id}>
            <button className={'funil-item' + (ativo === f.id ? ' ativo' : '')} onClick={() => onEscolher(ativo === f.id ? 'todos' : f.id)} aria-pressed={ativo === f.id}>
              <span className={'amostra faixa-' + f.id} aria-hidden="true" />
              <span className="funil-nome"><b>{f.nome}</b><small>{f.dica}</small></span>
              <span className="funil-num"><b className="num">{f.qtd}</b>{f.id !== 'quitado' && <small className="num">{fmt(f.total)}</small>}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
