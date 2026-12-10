import { fmt } from '../lib/formato.js';
import Icone from './Icone.jsx';

/** Faixa de números do topo (estilo painel de CRM). */
export default function Kpis({ k }) {
  const itens = [
    { rotulo: 'A receber', valor: fmt(k.aReceber), nota: `${k.devedores} ${k.devedores === 1 ? 'cliente deve' : 'clientes devem'}`, icone: 'dinheiro', cor: 'coral' },
    { rotulo: 'Cobrar já', valor: String(k.atrasados), nota: 'devendo há mais de 30 dias', icone: 'alerta', cor: 'manteiga' },
    { rotulo: 'Vendeu hoje', valor: fmt(k.hoje.vendido), nota: `à vista ${fmt(k.hoje.avista)}`, icone: 'grafico', cor: 'ceu' },
    { rotulo: 'Entrou hoje', valor: fmt(k.hoje.entrou), nota: `${k.clientes} ${k.clientes === 1 ? 'cliente' : 'clientes'} na caderneta`, icone: 'ok', cor: 'folha' },
  ];
  return (
    <ul className="kpis" aria-label="Resumo">
      {itens.map((i, n) => (
        <li key={i.rotulo} className={'kpi kpi-cor-' + i.cor} style={{ '--i': n }}>
          <span className="kpi-rotulo"><Icone nome={i.icone} />{i.rotulo}</span>
          <strong className="num">{i.valor}</strong>
          <small>{i.nota}</small>
        </li>
      ))}
    </ul>
  );
}
