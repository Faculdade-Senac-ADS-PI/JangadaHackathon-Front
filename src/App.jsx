import { useState } from 'react';
import { useCaderneta } from './hooks/useCaderneta.js';
import { useRota, ir, voltar } from './hooks/useRota.js';
import { clientesAtivos } from './lib/dominio.js';
import TelaInicio from './components/TelaInicio.jsx';
import TelaCliente from './components/TelaCliente.jsx';
import TelaAgenda from './components/TelaAgenda.jsx';
import TelaAjustes from './components/TelaAjustes.jsx';
import ModalLancamento from './components/ModalLancamento.jsx';
import Toast from './components/Toast.jsx';

export default function App() {
  const cad = useCaderneta();
  const rota = useRota();
  const [modal, setModal] = useState(null); // { modo: 'fiado' | 'recebi' | 'avista', cliente? }
  const { dados } = cad;

  const cliente = rota.tela === 'cliente' ? clientesAtivos(dados).find((c) => c.id === rota.id) : null;
  const titulos = { inicio: dados.config.loja || 'Caderneta', agenda: 'Agenda', config: 'Ajustes' };
  const titulo = rota.tela === 'cliente' ? (cliente?.nome ?? '') : titulos[rota.tela];

  return (
    <>
      <header className="topo">
        {rota.tela !== 'inicio' && <button className="icone-btn" onClick={voltar} aria-label="Voltar">←</button>}
        <h1>{titulo}</h1>
        {rota.tela === 'inicio' && (
          <button className="icone-btn" onClick={() => ir('config')} aria-label="Ajustes">⚙</button>
        )}
      </header>

      <main>
        {rota.tela === 'inicio' && <TelaInicio dados={dados} abrir={setModal} carregarExemplo={cad.carregarExemplo} />}
        {rota.tela === 'cliente' && (cliente
          ? <TelaCliente dados={dados} cliente={cliente} abrir={setModal} definirTelefone={cad.definirTelefone} />
          : <p className="vazio">Cliente não encontrado. <button className="btn-link" onClick={() => ir('')}>Voltar ao início</button></p>)}
        {rota.tela === 'agenda' && <TelaAgenda dados={dados} />}
        {rota.tela === 'config' && <TelaAjustes cad={cad} />}
      </main>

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
}
