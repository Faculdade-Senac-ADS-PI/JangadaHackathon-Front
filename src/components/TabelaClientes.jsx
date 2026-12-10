import { fmt, fmtData, quandoTexto } from '../lib/formato.js';
import { ir } from '../hooks/useRota.js';
import Faixa from './Faixa.jsx';
import Icone from './Icone.jsx';

/** Tabela de clientes (computador): situação, desde quando, saldo e ações na própria linha. */
export default function TabelaClientes({ lista, abrir, cobrar }) {
  if (lista.length === 0) return <p className="vazio">Nenhum cliente nesta lista.</p>;
  return (
    <div className="tabela-rolagem">
      <table className="tabela">
        <thead>
          <tr>
            <th scope="col">Cliente</th>
            <th scope="col">Situação</th>
            <th scope="col">Deve desde</th>
            <th scope="col" className="direita">Saldo</th>
            <th scope="col"><span className="so-leitor">Ações</span></th>
          </tr>
        </thead>
        <tbody>
          {lista.map((c, i) => {
            const devendo = c.saldo > 0;
            return (
              <tr key={c.id} style={{ '--i': Math.min(i, 12) }}>
                <td>
                  <button className="celula-cliente" onClick={() => ir('c/' + c.id)}>
                    <span className="avatar">{c.nome.charAt(0).toUpperCase()}</span>
                    <span className="info">
                      <b>{c.nome}</b>
                      <small>{c.telefone || 'sem telefone'}</small>
                    </span>
                  </button>
                </td>
                <td><Faixa id={c.faixa} /></td>
                <td>{devendo ? <>{fmtData(c.desde)} <small className="sub dias-rel">({quandoTexto(c.desde)})</small></> : <span className="sub">—</span>}</td>
                <td className={'direita num valor-celula' + (devendo ? ' devendo' : '')}>
                  {devendo ? fmt(c.saldo) : c.saldo < 0 ? 'tem ' + fmt(-c.saldo) : fmt(0)}
                </td>
                <td>
                  <div className="acoes-linha">
                    <button className="btn btn-pequeno btn-whats" disabled={!devendo} onClick={() => cobrar(c)}><Icone nome="conversa" />Cobrar</button>
                    <button className="btn btn-pequeno btn-recebi" disabled={!devendo} onClick={() => abrir({ modo: 'recebi', cliente: c })}><Icone nome="ok" />Recebi</button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
