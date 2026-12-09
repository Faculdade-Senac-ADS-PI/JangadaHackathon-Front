import { fmt } from '../lib/formato.js';
import Icone from './Icone.jsx';

const INICIAL = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** Barras das vendas dos últimos dias. Cada barra tem o valor escrito no texto de apoio (leitura sem ver a cor). */
export default function GraficoVendas({ dias }) {
  const maior = Math.max(1, ...dias.map((d) => d.vendido));
  const total = dias.reduce((s, d) => s + d.vendido, 0);
  if (total === 0) return null;

  return (
    <section className="painel grafico" aria-label="Vendas dos últimos dias">
      <header className="painel-topo">
        <Icone nome="grafico" /><h2>Vendas dos últimos {dias.length} dias</h2>
      </header>
      <div className="barras" role="img" aria-label={`Total vendido: ${fmt(total)}`}>
        <p className="eixo">{fmt(maior)}</p>
        {dias.map((d, i) => {
          const dia = new Date(d.dia);
          const hoje = i === dias.length - 1;
          return (
            <div key={d.dia} className={'barra-dia' + (hoje ? ' hoje-barra' : '')} title={`${dia.toLocaleDateString('pt-BR')}: ${fmt(d.vendido)}`}>
              <span className="barra-col" style={{ '--h': Math.max(d.vendido / maior, d.vendido ? 0.04 : 0), '--i': i }} />
              <small>{INICIAL[dia.getDay()]}</small>
            </div>
          );
        })}
      </div>
      <p className="sub">Total no período: <b className="num">{fmt(total)}</b></p>
    </section>
  );
}
