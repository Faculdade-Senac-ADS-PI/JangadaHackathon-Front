import Icone from './Icone.jsx';
import Kpis from './Kpis.jsx';
import Assistente from './Assistente.jsx';
import Funil from './Funil.jsx';
import Filtros from './Filtros.jsx';
import Atividade from './Atividade.jsx';
import GraficoVendas from './GraficoVendas.jsx';
import TabelaClientes from './TabelaClientes.jsx';

/** Home no computador: painel de CRM em duas colunas (tabela de clientes à esquerda, análises à direita). */
export default function InicioDesktop({ dados, abrir, carregarExemplo, base, k, faixas, atividade, vendas, filtrada, cobrar, busca, setBusca, filtro, setFiltro, vazio }) {
  return (
    <section className="dash">
      <div className="dash-topo">
        <div>
          <h2>Visão geral</h2>
          <p className="sub">{vazio ? 'Comece anotando uma venda' : 'Quem deve, quem pagou e o que cobrar hoje'}</p>
        </div>
        <div className="dash-acoes">
          <button className="btn btn-fiado" onClick={() => abrir({ modo: 'fiado' })}><Icone nome="mais" />Anotar fiado</button>
          <button className="btn btn-recebi" onClick={() => abrir({ modo: 'recebi' })}><Icone nome="ok" />Recebi</button>
          <button className="btn btn-avista" onClick={() => abrir({ modo: 'avista' })}><Icone nome="dinheiro" />Vendi à vista</button>
        </div>
      </div>

      {vazio ? (
        <div className="vazio-central">
          <span className="icone-grande"><Icone nome="estrela" /></span>
          <h2>Sua caderneta está vazia</h2>
          <p>Use os botões acima para anotar o primeiro fiado ou a primeira venda.</p>
          <button className="btn btn-claro" onClick={carregarExemplo}>Ver com dados de exemplo</button>
        </div>
      ) : (
        <>
          <Kpis k={k} />
          <div className="dash-grade">
            <div className="dash-principal">
            <section className="painel painel-clientes" aria-label="Clientes">
              <header className="painel-topo">
                <Icone nome="usuarios" /><h2>Meus clientes</h2><span className="contador num">{filtrada.length}</span>
              </header>
              <div className="barra-ferramentas">
                <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar" aria-label="Procurar cliente" autoComplete="off" />
                <Filtros lista={base} ativo={filtro} onEscolher={setFiltro} />
              </div>
              <TabelaClientes lista={filtrada} abrir={abrir} cobrar={cobrar} />
            </section>
            <GraficoVendas dias={vendas} />
            </div>

            <aside className="dash-lado">
              <Assistente dados={dados} />
              <Funil faixas={faixas} ativo={filtro} onEscolher={setFiltro} />
              <Atividade itens={atividade} />
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
