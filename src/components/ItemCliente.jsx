import { fmt, fmtData, quandoTexto, diasDesde } from '../lib/formato.js';
import { ir } from '../hooks/useRota.js';

export default function ItemCliente({ cliente: c }) {
  const devendo = c.saldo > 0;
  const atrasado = devendo && diasDesde(c.desde) > 30;
  const quando = devendo
    ? `deve desde ${fmtData(c.desde)} · ${quandoTexto(c.desde)}`
    : (c.ultimo ? `último movimento ${quandoTexto(c.ultimo)}` : 'sem movimento');

  return (
    <li>
      <button className="cliente-item" onClick={() => ir('c/' + c.id)}>
        <span className="avatar">{c.nome.charAt(0).toUpperCase()}</span>
        <span className="info">
          <span className="nome">{c.nome}</span>
          <span className={'quando' + (atrasado ? ' atrasado' : '')}>{quando}</span>
        </span>
        {devendo
          ? <span className="valor devendo">{fmt(c.saldo)}</span>
          : <span className="valor quitado">{c.saldo < 0 ? 'crédito ' + fmt(-c.saldo) : 'em dia'}</span>}
      </button>
    </li>
  );
}
