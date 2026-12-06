import { useMemo } from 'react';
import { resumoSemana } from '../lib/dominio.js';
import { fmt } from '../lib/formato.js';
import ItemCliente from './ItemCliente.jsx';

export default function TelaResumo({ dados }) {
  const r = useMemo(() => resumoSemana(dados), [dados]);
  return (
    <section>
      <p className="sub centro">Últimos 7 dias</p>
      <div className="grade-indicadores">
        <div className="ind"><span>Vendido fiado</span><strong>{fmt(r.fiado)}</strong></div>
        <div className="ind"><span>Recebido</span><strong>{fmt(r.recebido)}</strong></div>
        <div className="ind destaque">
          <span>Recuperado</span>
          <strong>{r.taxaRecuperacao === null ? '—' : Math.round(r.taxaRecuperacao * 100) + '%'}</strong>
          <small>do que estava em aberto na semana</small>
        </div>
        <div className="ind">
          <span>Dias p/ receber (média)</span>
          <strong>{r.diasMedios === null ? '—' : Math.round(r.diasMedios) + ' dias'}</strong>
        </div>
      </div>
      <h2 className="secao">Passou de 30 dias</h2>
      {r.atrasados.length
        ? <ul className="lista">{r.atrasados.map((c) => <ItemCliente key={c.id} cliente={c} />)}</ul>
        : <p className="sub centro">Ninguém atrasado. 👏</p>}
    </section>
  );
}
