import { useEffect, useState } from 'react';
import Icone from './Icone.jsx';
import { fmt, fmtData, quandoTexto } from '../lib/formato.js';
import { cobrarPeloWhats, pedirTelefone } from '../lib/cobranca.js';

export default function TelaCliente({ dados, cliente, abrir, definirTelefone, buscarExtrato }) {
  const [extrato, setExtrato] = useState(null);
  const [falhou, setFalhou] = useState(false);

  // o extrato vem da API; recarrega quando os dados mudam (depois de anotar, receber ou desfazer)
  useEffect(() => {
    let vivo = true;
    buscarExtrato(cliente.id)
      .then((x) => { if (vivo) { setExtrato(x); setFalhou(false); } })
      .catch(() => { if (vivo) setFalhou(true); });
    return () => { vivo = false; };
  }, [cliente.id, dados, buscarExtrato]);

  const saldo = cliente.saldo;
  const desde = cliente.desde;
  const devendo = saldo > 0;

  const cobrar = () => cobrarPeloWhats({ cliente, saldo, desde, config: dados.config, definirTelefone });

  const editarTelefone = () => {
    const t = pedirTelefone(cliente);
    if (t !== null && t !== cliente.telefone) definirTelefone(cliente.id, t);
  };

  return (
    <section>
      <div className={'total-card' + (devendo ? '' : ' zerado')}>
        <span className="rotulo">{devendo ? 'Está devendo' : 'Situação'}</span>
        <strong>{devendo ? fmt(saldo) : (saldo < 0 ? `Ele tem ${fmt(-saldo)}` : 'Tudo pago')}</strong>
        {devendo && <span className="sub">desde {fmtData(desde)} ({quandoTexto(desde)})</span>}
      </div>

      <div className="acoes-grandes tres">
        <button className="btn btn-fiado" onClick={() => abrir({ modo: 'fiado', cliente })}><Icone nome="mais" />Fiado</button>
        <button className="btn btn-recebi" onClick={() => abrir({ modo: 'recebi', cliente })} disabled={!devendo}><Icone nome="ok" />Recebi</button>
        <button className="btn btn-whats" onClick={cobrar} disabled={!devendo}><Icone nome="conversa" />Cobrar</button>
      </div>

      <div className="linha-tel">
        <span>{cliente.telefone ? `Telefone: ${cliente.telefone}` : 'Sem telefone'}</span>
        <button className="btn-link" onClick={editarTelefone}>Editar telefone</button>
      </div>

      <h2 className="secao">Histórico</h2>
      {!extrato && !falhou && <p className="sub">Carregando…</p>}
      {falhou && !extrato && <p className="erro">Não foi possível carregar o histórico. Confira a internet.</p>}
      {extrato && (
        <ul className="lista historico">
          {extrato.lancs.length === 0 && <li><span className="desc">Sem lançamentos.</span></li>}
          {extrato.lancs.map((l, i) => (
            <li key={l.id} style={{ '--i': Math.min(i, 10) }}>
              <span>
                <b>{fmtData(l.data)}</b> {l.tipo === 'fiado' ? 'Fiado' : 'Pagou'}
                {l.descricao && <><br /><span className="desc">{l.descricao}</span></>}
              </span>
              {l.tipo === 'fiado' && extrato.falta[l.id] !== l.valor ? (
                <span className="v fiado empilha">
                  <s>+ {fmt(l.valor)}</s>
                  {extrato.falta[l.id] === 0 ? <small className="verde">pago</small> : <small>falta {fmt(extrato.falta[l.id])}</small>}
                </span>
              ) : (
                <span className={'v ' + l.tipo}>{l.tipo === 'fiado' ? '+' : '−'} {fmt(l.valor)}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
