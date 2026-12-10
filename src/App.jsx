import { useState } from 'react';
import { useCaderneta } from './hooks/useCaderneta.js';
import { useRota, ir, voltar } from './hooks/useRota.js';
import { useTema } from './hooks/useTema.js';
import { useDesktop } from './hooks/useDesktop.js';
import TelaEntrar from './components/TelaEntrar.jsx';
import TelaInicio from './components/TelaInicio.jsx';
import TelaCliente from './components/TelaCliente.jsx';
import TelaAgenda from './components/TelaAgenda.jsx';
import TelaAjustes from './components/TelaAjustes.jsx';
import TelaPrecos from './components/TelaPrecos.jsx';
import ModalLancamento from './components/ModalLancamento.jsx';
import Toast from './components/Toast.jsx';
import BarraAbas from './components/BarraAbas.jsx';
import BarraLateral from './components/BarraLateral.jsx';
import BotaoTema from './components/BotaoTema.jsx';
import Icone from './components/Icone.jsx';

export default function App() {
  const cad = useCaderneta();
  const rota = useRota();
  const tema = useTema();
  const desktop = useDesktop();
  const [modal, setModal] = useState(null); // { modo: 'fiado' | 'recebi' | 'avista', cliente? }
  const { dados } = cad;

  // 1) sem login: tela de entrada
  if (!cad.sessao) return <TelaEntrar cad={cad} tema={tema} />;

  // 2) primeira carga (ou falha dela): tela cheia, sem mostrar números vazios
  if (cad.carga === 'carregando' || cad.carga === 'parado') {
    return (
      <div className="centro-tela" role="status">
        <span className="girando" aria-hidden="true" />
        <p>Abrindo a sua caderneta…</p>
      </div>
    );
  }
  if (cad.carga === 'erro') {
    return (
      <div className="centro-tela" role="alert">
        <h2>{cad.erro?.status === 0 ? 'Sem internet' : 'Algo deu errado'}</h2>
        <p>{cad.erro?.status === 0 ? 'Confira a conexão e tente de novo.' : cad.erro?.message}</p>
        <button className="btn" onClick={() => cad.recarregar()}><Icone nome="zap" />Tentar de novo</button>
        <button className="btn-link" onClick={cad.sair}>Sair</button>
      </div>
    );
  }

  const cliente = rota.tela === 'cliente' ? dados.clientes.find((c) => c.id === rota.id) : null;
  const titulos = { inicio: dados.config.loja || 'Caderneta', agenda: 'Agenda', precos: 'Preços', config: 'Ajustes' };
  const titulo = rota.tela === 'cliente' ? (cliente?.nome ?? '') : titulos[rota.tela];

  const botaoVoltar = rota.tela === 'cliente' && (
    <button className="icone-btn" onClick={voltar} aria-label="Voltar"><Icone nome="voltar" />Voltar</button>
  );

  const semConexao = cad.erro?.status === 0 && (
    <div className="estado sem-conexao" role="status">
      Sem internet. Os números podem estar desatualizados.
      <button className="btn-link" onClick={() => cad.recarregar({ silencioso: true })}>Tentar de novo</button>
    </div>
  );

  const telas = (
    <>
      {semConexao}
      {rota.tela === 'inicio' && (
        <TelaInicio dados={dados} abrir={setModal} carregarExemplo={cad.carregarExemplo} definirTelefone={cad.definirTelefone} />
      )}
      {rota.tela === 'cliente' && (cliente
        ? <TelaCliente dados={dados} cliente={cliente} abrir={setModal} definirTelefone={cad.definirTelefone} buscarExtrato={cad.buscarExtrato} />
        : <p className="vazio">Cliente não encontrado. <button className="btn-link" onClick={() => ir('')}>Voltar ao início</button></p>)}
      {rota.tela === 'agenda' && <TelaAgenda dados={dados} buscarMes={cad.buscarMes} />}
      {rota.tela === 'precos' && <TelaPrecos cad={cad} />}
      {rota.tela === 'config' && <TelaAjustes cad={cad} />}
    </>
  );

  const sobreposicoes = (
    <>
      {modal && (
        <ModalLancamento
          {...modal}
          dados={dados}
          fechar={() => setModal(null)}
          anotarFiado={cad.anotarFiado}
          registrarPagamento={cad.registrarPagamento}
          registrarAvista={cad.registrarAvista}
        />
      )}
      {cad.toast && <Toast key={cad.toast.id} {...cad.toast} fechar={cad.fecharToast} />}
    </>
  );

  if (desktop) {
    return (
      <div className="app-desktop">
        <BarraLateral atual={rota.tela} loja={dados.config.loja} tema={tema} />
        <div className="conteudo">
          {rota.tela !== 'inicio' && (
            <header className="cabeca">
              {botaoVoltar}
              <h1>{titulo}</h1>
            </header>
          )}
          <main className="largo">{telas}</main>
        </div>
        {sobreposicoes}
      </div>
    );
  }

  return (
    <>
      <header className="topo">
        {botaoVoltar}
        <h1>{titulo}</h1>
        <BotaoTema tema={tema.tema} alternar={tema.alternar} />
      </header>
      <main>{telas}</main>
      <BarraAbas atual={rota.tela} />
      {sobreposicoes}
    </>
  );
}
