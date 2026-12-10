import { fmt } from '../lib/formato.js';
import { ir } from '../hooks/useRota.js';
import Icone from './Icone.jsx';
import ItemCliente from './ItemCliente.jsx';
import Assistente from './Assistente.jsx';
import Funil from './Funil.jsx';
import Filtros from './Filtros.jsx';
import Atividade from './Atividade.jsx';

/** Home no celular: uma coluna, do mais urgente (quanto devem) para o detalhe (lista e atividade). */
export default function InicioMobile({ dados, abrir, carregarExemplo, base, k, faixas, atividade, filtrada, busca, setBusca, filtro, setFiltro, vazio }) {
  const total = k.aReceber;
  let sub = '';
  if (k.devedores) {
    sub = `${k.devedores} ${k.devedores === 1 ? 'pessoa deve' : 'pessoas devem'}` + (k.atrasados ? ` · ${k.atrasados} há mais de 30 dias` : '');
  } else if (base.length) sub = 'Ninguém está devendo';

  return (
    <section>
      <div className={'total-card' + (total === 0 ? ' zerado' : '')}>
        <span className="rotulo">A receber</span>
        <strong>{fmt(total)}</strong>
        <span className="sub">{sub}</span>
      </div>

      <div className="acoes-grandes">
        <button className="btn btn-fiado" onClick={() => abrir({ modo: 'fiado' })}><Icone nome="mais" />Anotar fiado</button>
        <button className="btn btn-recebi" onClick={() => abrir({ modo: 'recebi' })}><Icone nome="ok" />Recebi</button>
        <button className="btn btn-avista" onClick={() => abrir({ modo: 'avista' })}><Icone nome="dinheiro" />Vendi à vista</button>
      </div>

      {!vazio && (
        <button className="hoje" onClick={() => ir('agenda')}>
          <span>
            <span className="rot">Hoje</span>
            Vendeu <b>{fmt(k.hoje.vendido)}</b> · entrou <b>{fmt(k.hoje.entrou)}</b>
          </span>
          <span className="link"><Icone nome="agenda" />Agenda<Icone nome="proximo" /></span>
        </button>
      )}

      {k.devedores > 0 && <Funil faixas={faixas} ativo={filtro} onEscolher={setFiltro} />}
      <Assistente dados={dados} />

      {base.length > 0 && (
        <section className="painel" aria-label="Clientes">
          <header className="painel-topo"><Icone nome="usuarios" /><h2>Meus clientes</h2><span className="contador num">{filtrada.length}</span></header>
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar" aria-label="Procurar cliente" autoComplete="off" />
          <Filtros lista={base} ativo={filtro} onEscolher={setFiltro} />
          <ul className="lista">
            {filtrada.map((c, i) => <ItemCliente key={c.id} cliente={c} indice={i} />)}
          </ul>
          {filtrada.length === 0 && <p className="vazio">Ninguém nesta lista.</p>}
        </section>
      )}

      <Atividade itens={atividade} />

      {vazio && (
        <div className="vazio-central">
          <span className="icone-grande"><Icone nome="estrela" /></span>
          <h2>Sua caderneta está vazia</h2>
          <p>Toque em <b>Anotar fiado</b> ou <b>Vendi à vista</b> para começar.</p>
          <button className="btn btn-claro" onClick={carregarExemplo}>Ver com dados de exemplo</button>
        </div>
      )}
    </section>
  );
}

