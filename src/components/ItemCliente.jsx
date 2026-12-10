import { fmt, quandoTexto, diasDesde } from '../lib/formato.js';
import { ir } from '../hooks/useRota.js';

export default function ItemCliente({ cliente: c, indice = 0 }) {
  const devendo = c.saldo > 0;
  const atrasado = devendo && diasDesde(c.desde) > 30;
  const dias = devendo ? diasDesde(c.desde) : 0;
  const deve = dias <= 0 ? 'deve desde hoje' : dias === 1 ? 'deve desde ontem' : `deve há ${dias} dias`;
  const quando = devendo ? deve : (c.ultimo ? `último movimento ${quandoTexto(c.ultimo)}` : 'sem movimento');

  return (
    <li style={{ '--i': Math.min(indice, 10) }}>
      <button className="cliente-item" onClick={() => ir('c/' + c.id)}>
        <span className="avatar">{c.nome.charAt(0).toUpperCase()}</span>
        <span className="info">
          <span className="nome">{c.nome}</span>
          <span className={'quando' + (atrasado ? ' atrasado' : '')}>{quando}</span>
        </span>
        {devendo
          ? <span className="valor devendo">{fmt(c.saldo)}</span>
          : <span className="valor quitado">{c.saldo < 0 ? 'ele tem ' + fmt(-c.saldo) : 'tudo pago'}</span>}
      </button>
    </li>
  );
}
