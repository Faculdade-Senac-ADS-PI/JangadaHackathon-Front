import { useMemo, useState } from 'react';
import { clientesComSituacao, lancamentosAtivos, resumoDia } from '../lib/dominio.js';
import { fmt, normal, diasDesde } from '../lib/formato.js';
import { ir } from '../hooks/useRota.js';
import ItemCliente from './ItemCliente.jsx';

export default function TelaInicio({ dados, abrir, carregarExemplo }) {
  const [busca, setBusca] = useState('');
  const lista = useMemo(() => clientesComSituacao(dados), [dados]);
  const hoje = useMemo(() => resumoDia(dados), [dados]);
  const temMovimento = lancamentosAtivos(dados).length > 0;

  const devedores = lista.filter((c) => c.saldo > 0);
  const total = devedores.reduce((s, c) => s + c.saldo, 0);
  const atrasados = devedores.filter((c) => diasDesde(c.desde) > 30).length;

  let sub = '';
  if (devedores.length) {
    sub = `${devedores.length} ${devedores.length === 1 ? 'pessoa deve' : 'pessoas devem'}`
      + (atrasados ? ` · ${atrasados} há mais de 30 dias` : '');
  } else if (lista.length) sub = 'Ninguém devendo 🎉';

  const q = normal(busca);
  const filtrada = lista
    .filter((c) => !q || normal(c.nome).includes(q))
    .sort((a, b) => (b.saldo > 0) - (a.saldo > 0)
      || (a.desde ?? Infinity) - (b.desde ?? Infinity)
      || b.ultimo - a.ultimo);

  return (
    <section>
      <div className={'total-card' + (total === 0 ? ' zerado' : '')}>
        <span className="rotulo">A receber</span>
        <strong>{fmt(total)}</strong>
        <span className="sub">{sub}</span>
      </div>

      <div className="acoes-grandes">
        <button className="btn btn-fiado" onClick={() => abrir({ modo: 'fiado' })}>＋ Anotar fiado</button>
        <button className="btn btn-recebi" onClick={() => abrir({ modo: 'recebi' })}>✓ Recebi</button>
        <button className="btn btn-avista" onClick={() => abrir({ modo: 'avista' })}>💵 Vendi à vista</button>
      </div>

      {temMovimento && (
        <button className="hoje" onClick={() => ir('agenda')}>
          <span>
            <span className="rot">Hoje</span>
            Vendeu <b>{fmt(hoje.vendido)}</b> · entrou <b>{fmt(hoje.entrou)}</b>
          </span>
          <span className="link">📅 Agenda ›</span>
        </button>
      )}

      {lista.length > 0 && (
        <>
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar cliente…" autoComplete="off" />
          <ul className="lista">{filtrada.map((c) => <ItemCliente key={c.id} cliente={c} />)}</ul>
        </>
      )}

      {!temMovimento && lista.length === 0 && (
        <div className="vazio">
          <p>Nada anotado ainda.</p>
          <p>Toque em <b>＋ Anotar fiado</b> ou <b>💵 Vendi à vista</b> para começar.</p>
          <button className="btn-link" onClick={carregarExemplo}>Ver com dados de exemplo</button>
        </div>
      )}
    </section>
  );
}
