import { situacao } from '../lib/dominio.js';
import { fmt, fmtData, quandoTexto } from '../lib/formato.js';
import { mensagemCobranca, linkWhats, soDigitos } from '../lib/whatsapp.js';

function pedirTelefone(cliente) {
  const t = window.prompt(`Telefone (WhatsApp) de ${cliente.nome}, com DDD:`, cliente.telefone || '');
  if (t === null) return null;
  const d = soDigitos(t);
  if (d && d.length < 10) { window.alert('Telefone incompleto. Coloque o DDD + número.'); return null; }
  return t.trim();
}

export default function TelaCliente({ dados, cliente, abrir, definirTelefone }) {
  const s = situacao(dados, cliente.id);
  const devendo = s.saldo > 0;

  const cobrar = () => {
    let telefone = cliente.telefone;
    if (!telefone) {
      telefone = pedirTelefone(cliente);
      if (telefone === null) return;
      if (telefone) definirTelefone(cliente.id, telefone);
    }
    const texto = mensagemCobranca({ nome: cliente.nome, saldo: s.saldo, desde: s.desde, ...dados.config });
    window.open(linkWhats(telefone, texto), '_blank', 'noopener');
  };

  const editarTelefone = () => {
    const t = pedirTelefone(cliente);
    if (t !== null && t !== cliente.telefone) definirTelefone(cliente.id, t);
  };

  return (
    <section>
      <div className={'total-card' + (devendo ? '' : ' zerado')}>
        <span className="rotulo">{devendo ? 'Deve' : 'Situação'}</span>
        <strong>{devendo ? fmt(s.saldo) : (s.saldo < 0 ? `Crédito ${fmt(-s.saldo)}` : 'Em dia ✓')}</strong>
        {devendo && <span className="sub">desde {fmtData(s.desde)} ({quandoTexto(s.desde)})</span>}
      </div>

      <div className="acoes-grandes tres">
        <button className="btn btn-fiado" onClick={() => abrir({ modo: 'fiado', cliente })}>＋ Fiado</button>
        <button className="btn btn-recebi" onClick={() => abrir({ modo: 'recebi', cliente })} disabled={!devendo}>✓ Recebi</button>
        <button className="btn btn-whats" onClick={cobrar} disabled={!devendo}>💬 Cobrar</button>
      </div>

      <div className="linha-tel">
        <span>{cliente.telefone ? `📱 ${cliente.telefone}` : 'Sem telefone'}</span>
        <button className="btn-link" onClick={editarTelefone}>Editar telefone</button>
      </div>

      <h2 className="secao">Histórico</h2>
      <ul className="lista historico">
        {s.lancs.length === 0 && <li><span className="desc">Sem lançamentos.</span></li>}
        {s.lancs.slice().reverse().map((l) => (
          <li key={l.id}>
            <span>
              <b>{fmtData(l.data)}</b> {l.tipo === 'fiado' ? 'Fiado' : 'Pagou'}
              {l.descricao && <><br /><span className="desc">{l.descricao}</span></>}
            </span>
            {l.tipo === 'fiado' && s.falta[l.id] !== l.valor ? (
              <span className="v fiado empilha">
                <s>+ {fmt(l.valor)}</s>
                {s.falta[l.id] === 0 ? <small className="verde">pago ✓</small> : <small>falta {fmt(s.falta[l.id])}</small>}
              </span>
            ) : (
              <span className={'v ' + l.tipo}>{l.tipo === 'fiado' ? '+' : '−'} {fmt(l.valor)}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
