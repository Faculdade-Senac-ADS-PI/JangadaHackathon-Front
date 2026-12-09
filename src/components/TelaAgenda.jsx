import { useEffect, useMemo, useState } from 'react';
import { inicioDia } from '../lib/crm.js';
import { fmt, DIA } from '../lib/formato.js';
import ItemCliente from './ItemCliente.jsx';

const nomeMes = (ano, mes) => {
  const t = new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

function rotuloDia(dia) {
  const hoje = inicioDia(Date.now());
  const data = new Date(dia).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  if (dia === hoje) return `Hoje · ${data}`;
  if (dia === inicioDia(hoje - DIA / 2)) return `Ontem · ${data}`;
  const semana = new Date(dia).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  return `${semana.charAt(0).toUpperCase() + semana.slice(1)} · ${data}`;
}

const hora = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** Valor do lançamento; no fiado, mostra quanto ainda falta depois dos pagamentos. */
function ValorLancamento({ l }) {
  if (l.tipo === 'pagamento') return <span className="v pagamento">+{fmt(l.valor)}</span>;
  if (l.tipo !== 'fiado' || l.falta === l.valor) return <span className={'v ' + l.tipo}>{fmt(l.valor)}</span>;
  return (
    <span className="v fiado empilha">
      <s>{fmt(l.valor)}</s>
      {l.falta === 0
        ? <small className="verde">pago</small>
        : <small>falta {fmt(l.falta)}</small>}
    </span>
  );
}

/** Resumo do fiado do dia: valor anotado e quanto dele ainda falta receber. */
function FiadoDoDia({ d }) {
  if (d.faltaFiado === d.fiado) return <span className="laranja">fiado {fmt(d.fiado)}</span>;
  if (d.faltaFiado === 0) return <span className="laranja">fiado {fmt(d.fiado)} <span className="verde">· pago</span></span>;
  return <span className="laranja">fiado {fmt(d.fiado)} · falta {fmt(d.faltaFiado)}</span>;
}

function DescricaoLancamento({ l }) {
  const quem = l.nome || 'Cliente';
  if (l.tipo === 'avista') return <>À vista{l.descricao && <span className="desc"> · {l.descricao}</span>}</>;
  if (l.tipo === 'fiado') return <>Fiado · <b>{quem}</b>{l.descricao && <span className="desc"> · {l.descricao}</span>}</>;
  return <>Pagou · <b>{quem}</b></>;
}

export default function TelaAgenda({ dados, buscarMes }) {
  const agora = new Date();
  const [ref, setRef] = useState({ ano: agora.getFullYear(), mes: agora.getMonth() });
  const [aberto, setAberto] = useState(null);

  const mesAtual = ref.ano === agora.getFullYear() && ref.mes === agora.getMonth();
  const [remoto, setRemoto] = useState(null);
  const [falhou, setFalhou] = useState(false);

  // o mês atual já vem carregado; os outros meses são buscados na API
  useEffect(() => {
    if (mesAtual) return undefined;
    let vivo = true;
    setRemoto(null);
    setFalhou(false);
    buscarMes(ref.ano, ref.mes).then((x) => { if (vivo) setRemoto(x); }).catch(() => { if (vivo) setFalhou(true); });
    return () => { vivo = false; };
  }, [ref, mesAtual, buscarMes]);

  const r = mesAtual ? dados.mes : remoto;
  const lista30 = useMemo(() => dados.clientes.filter((c) => c.faixa === 'atrasado').sort((a, b) => a.desde - b.desde), [dados]);

  const mudarMes = (delta) => {
    const d = new Date(ref.ano, ref.mes + delta, 1);
    setRef({ ano: d.getFullYear(), mes: d.getMonth() });
    setAberto(null);
  };

  return (
    <section>
      <div className="mes-nav">
        <button className="icone-btn escuro" onClick={() => mudarMes(-1)} aria-label="Mês anterior">‹</button>
        <h2>{nomeMes(ref.ano, ref.mes)}</h2>
        <button className="icone-btn escuro" onClick={() => mudarMes(1)} disabled={mesAtual} aria-label="Próximo mês">›</button>
      </div>

      {!r && (falhou
        ? <p className="erro centro">Não foi possível carregar este mês. Confira a internet.</p>
        : <p className="sub centro">Carregando…</p>)}
      {r && <>
      <div className="total-card mes-card">
        <span className="rotulo">Vendeu no mês</span>
        <strong>{fmt(r.vendido)}</strong>
        <dl className="linhas-mes">
          <div><dt>À vista</dt><dd>{fmt(r.avista)}</dd></div>
          <div><dt>Fiado (anotado)</dt><dd className="laranja">{fmt(r.fiado)}</dd></div>
          <div><dt>Recebido de fiado</dt><dd className="verde">{fmt(r.recebido)}</dd></div>
          <div className="separa"><dt>Entrou no caixa</dt><dd>{fmt(r.entrou)}</dd></div>
          <div><dt>{mesAtual ? 'A receber hoje' : 'Ficou a receber'}</dt><dd className="laranja">{fmt(r.aReceber)}</dd></div>
        </dl>
      </div>

      <div className="grade-indicadores">
        <div className="ind destaque">
          <span>Fiado recuperado</span>
          <strong>{r.taxaRecuperacao === null ? '—' : Math.round(r.taxaRecuperacao * 100) + '%'}</strong>
          <small>do que estava em aberto no mês</small>
        </div>
        <div className="ind">
          <span>Dias p/ receber (média)</span>
          <strong>{r.diasMedios === null ? '—' : Math.round(r.diasMedios) + ' dias'}</strong>
        </div>
      </div>

      <h2 className="secao">Dia a dia</h2>
      {r.dias.length === 0 && <p className="sub centro">Nenhum movimento neste mês.</p>}
      <ul className="lista dias">
        {r.dias.map((d) => {
          const estaAberto = aberto === d.dia;
          return (
            <li key={d.dia}>
              <button className="dia-item" onClick={() => setAberto(estaAberto ? null : d.dia)} aria-expanded={estaAberto}>
                <span className="dia-topo">
                  <b>{rotuloDia(d.dia)}</b>
                  <span>
                    {d.vendido > 0 ? <>Vendeu <b>{fmt(d.vendido)}</b></> : <>Entrou <b>{fmt(d.entrou)}</b></>}
                    {' '}{estaAberto ? '▴' : '▾'}
                  </span>
                </span>
                <span className="dia-partes">
                  {d.avista > 0 && <span>à vista {fmt(d.avista)}</span>}
                  {d.fiado > 0 && <FiadoDoDia d={d} />}
                  {d.recebido > 0 && <span className="verde">recebeu {fmt(d.recebido)}</span>}
                </span>
              </button>
              {estaAberto && (
                <ul className="dia-detalhe">
                  {d.lancs.map((l) => (
                    <li key={l.id}>
                      <span className="hora">{hora(l.data)}</span>
                      <span className="o-que"><DescricaoLancamento l={l} /></span>
                      <ValorLancamento l={l} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      </>}

      {mesAtual && lista30.length > 0 && (
        <>
          <h2 className="secao">Passou de 30 dias</h2>
          <ul className="lista">{lista30.map((c) => <ItemCliente key={c.id} cliente={c} />)}</ul>
        </>
      )}
    </section>
  );
}
