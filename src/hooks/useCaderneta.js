import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../lib/api.js';
import { capitaliza, novoId, fmt } from '../lib/formato.js';
import {
  estadoVazio, mesclar, alteradosDesde, registrosDesfazer, aplicarPatch,
  removerTudo, dadosExemplo, buscarClientePorNome,
} from '../lib/dominio.js';

const CHAVE = 'caderneta.v2';
const CHAVE_SYNC = 'caderneta.v2.ultimaSync';
const INTERVALO_SYNC = 30000;

function carregar() {
  try {
    const d = JSON.parse(localStorage.getItem(CHAVE));
    if (d && Array.isArray(d.clientes) && Array.isArray(d.lancamentos)) {
      return { ...estadoVazio(), ...d, config: { ...estadoVazio().config, ...d.config } };
    }
  } catch { /* começa do zero */ }
  return estadoVazio();
}

/**
 * Estado da Caderneta. Offline-first: tudo é salvo no celular na hora
 * e enviado ao backend Node em segundo plano quando houver internet.
 */
export function useCaderneta() {
  const [dados, setDados] = useState(carregar);
  const [sync, setSync] = useState({ estado: 'parado', em: null });
  const [toast, setToast] = useState(null);

  const ref = useRef(dados);
  const ultimaSync = useRef(Number(localStorage.getItem(CHAVE_SYNC)) || 0);
  const rodando = useRef(false);
  const pendente = useRef(false);
  const timer = useRef(null);
  const agendarRef = useRef(() => {});

  const definir = useCallback((novo) => {
    ref.current = novo;
    localStorage.setItem(CHAVE, JSON.stringify(novo));
    setDados(novo);
  }, []);

  const marcarSync = (t) => {
    ultimaSync.current = t;
    localStorage.setItem(CHAVE_SYNC, String(t));
  };

  const sincronizarAgora = useCallback(async () => {
    if (rodando.current) { pendente.current = true; return; }
    rodando.current = true;
    setSync((s) => ({ ...s, estado: 'sincronizando' }));
    try {
      if (!ref.current.codigo) {
        const { codigo } = await api.criarLoja();
        definir({ ...ref.current, codigo });
        marcarSync(0);
      }
      const inicio = Date.now() - 1;
      const remoto = await api.sincronizar(ref.current.codigo, alteradosDesde(ref.current, ultimaSync.current));
      definir(mesclar(ref.current, remoto));
      marcarSync(inicio);
      setSync({ estado: 'ok', em: Date.now() });
    } catch (e) {
      if (e.status === 404) {
        // a loja não existe mais no servidor: cria outra e reenvia tudo
        definir({ ...ref.current, codigo: null });
        marcarSync(0);
        pendente.current = true;
      }
      setSync((s) => ({ ...s, estado: 'offline' }));
    } finally {
      rodando.current = false;
      if (pendente.current) { pendente.current = false; agendarRef.current(500); }
    }
  }, [definir]);

  agendarRef.current = (ms = 800) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(sincronizarAgora, ms);
  };

  useEffect(() => {
    agendarRef.current(0);
    const online = () => agendarRef.current(0);
    window.addEventListener('online', online);
    const intervalo = setInterval(() => agendarRef.current(0), INTERVALO_SYNC);
    return () => { window.removeEventListener('online', online); clearInterval(intervalo); clearTimeout(timer.current); };
  }, []);

  /** Aplica uma alteração, salva, agenda o envio e oferece "Desfazer". */
  const alterar = useCallback((msg, fn, { desfazivel = true } = {}) => {
    const antes = ref.current;
    const depois = fn(antes, Date.now());
    definir(depois);
    agendarRef.current();
    setToast({
      id: novoId(),
      msg,
      desfazer: desfazivel ? () => {
        definir(aplicarPatch(ref.current, registrosDesfazer(antes, depois, Date.now())));
        agendarRef.current();
        setToast({ id: novoId(), msg: 'Desfeito' });
      } : null,
    });
  }, [definir]);

  // ---------- Ações ----------
  const anotarFiado = ({ nome, valor, descricao }) => {
    const existente = buscarClientePorNome(ref.current, nome);
    const nomeFinal = existente ? existente.nome : capitaliza(nome);
    alterar(`Anotado: ${fmt(valor)} para ${nomeFinal}`, (d, agora) => {
      let clientes = d.clientes;
      let cliente = existente;
      if (!cliente) {
        cliente = { id: novoId(), nome: nomeFinal, telefone: '', criadoEm: agora, atualizadoEm: agora };
        clientes = [...clientes, cliente];
      }
      const lanc = { id: novoId(), clienteId: cliente.id, tipo: 'fiado', valor, descricao, data: agora, atualizadoEm: agora };
      return { ...d, clientes, lancamentos: [...d.lancamentos, lanc] };
    });
  };

  const registrarPagamento = ({ cliente, valor }) => {
    alterar(`Recebido ${fmt(valor)} de ${cliente.nome}`, (d, agora) => ({
      ...d,
      lancamentos: [...d.lancamentos, { id: novoId(), clienteId: cliente.id, tipo: 'pagamento', valor, descricao: '', data: agora, atualizadoEm: agora }],
    }));
  };

  const registrarAvista = ({ valor, descricao }) => {
    alterar(`Venda à vista: ${fmt(valor)}`, (d, agora) => ({
      ...d,
      lancamentos: [...d.lancamentos, { id: novoId(), clienteId: '', tipo: 'avista', valor, descricao, data: agora, atualizadoEm: agora }],
    }));
  };

  const definirTelefone = (clienteId, telefone) => {
    alterar('Telefone salvo', (d, agora) => ({
      ...d,
      clientes: d.clientes.map((c) => (c.id === clienteId ? { ...c, telefone, atualizadoEm: agora } : c)),
    }));
  };

  const salvarConfig = ({ loja, pix }) => {
    alterar('Ajustes salvos', (d, agora) => ({ ...d, config: { loja, pix, atualizadoEm: agora } }));
  };

  const carregarExemplo = () => alterar('Dados de exemplo carregados', (d, agora) => dadosExemplo(d, agora));
  const apagarTudo = () => alterar('Tudo apagado', (d, agora) => removerTudo(d, agora));

  const restaurarBackup = (copia) => {
    alterar('Cópia restaurada', (d, agora) => {
      const novo = (r) => ({ ...r, atualizadoEm: agora, removido: !!r.removido });
      const limpo = removerTudo(d, agora - 1);
      return mesclar(limpo, {
        clientes: copia.clientes.map(novo),
        lancamentos: copia.lancamentos.map(novo),
        config: { loja: copia.config?.loja ?? '', pix: copia.config?.pix ?? '', atualizadoEm: agora },
      });
    });
  };

  /** Passa a usar a loja de outro aparelho (substitui os dados deste celular). */
  const usarCodigo = async (codigo) => {
    const remoto = await api.lerLoja(codigo.trim().toUpperCase());
    definir({ ...estadoVazio(), ...remoto });
    marcarSync(Date.now());
    setSync({ estado: 'ok', em: Date.now() });
    setToast({ id: novoId(), msg: `Conectado à loja ${remoto.codigo}` });
  };

  const fecharToast = useCallback(() => setToast(null), []); // estável: não reinicia o timer do toast

  return {
    dados, sync, toast, fecharToast,
    anotarFiado, registrarPagamento, registrarAvista, definirTelefone, salvarConfig,
    carregarExemplo, apagarTudo, restaurarBackup, usarCodigo, sincronizarAgora,
  };
}
