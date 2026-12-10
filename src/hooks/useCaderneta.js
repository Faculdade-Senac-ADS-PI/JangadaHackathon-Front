import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../lib/api.js';
import { adaptarCliente, adaptarExtrato, adaptarMes, adaptarInsights, mesVazio } from '../lib/adaptar.js';
import { capitaliza, novoId, fmt, normal } from '../lib/formato.js';
import { dadosExemplo } from '../lib/exemplo.js';

const ATUALIZAR_A_CADA = 60000;

const vazio = () => ({ codigo: null, config: { loja: '', pix: '' }, clientes: [], produtos: [], mes: mesVazio(), mesAnterior: mesVazio(), insights: null });

/** Mês anterior ao de `agora`: { ano, mes } com mes de 1 a 12. */
function doisMeses(agora = new Date()) {
  const a = { ano: agora.getFullYear(), mes: agora.getMonth() + 1 };
  const d = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
  return { atual: a, anterior: { ano: d.getFullYear(), mes: d.getMonth() + 1 } };
}

/** Procura um cliente pelo nome, sem ligar para maiúsculas e acentos. */
export function acharCliente(clientes, nome) {
  const n = normal(nome);
  return n ? clientes.find((c) => normal(c.nome) === n) : undefined;
}

/**
 * Estado da Caderneta. O app é sempre online: o servidor Java guarda tudo (fonte única de verdade).
 * Cada ação chama a API e depois recarrega os dados; sem internet, a ação falha com uma mensagem clara.
 */
export function useCaderneta() {
  const [sessao, setSessao] = useState(api.obterSessao);
  const [dados, setDados] = useState(vazio);
  const [carga, setCarga] = useState('parado'); // parado | carregando | pronto | erro
  const [erro, setErro] = useState(null);
  const [toast, setToast] = useState(null);

  const sessaoRef = useRef(sessao);
  const emCarga = useRef(false);

  useEffect(() => api.aoMudarSessao((s) => {
    sessaoRef.current = s;
    setSessao(s);
    if (!s) { setDados(vazio()); setCarga('parado'); }
  }), []);

  /** Busca tudo o que a tela precisa, em paralelo. */
  const recarregar = useCallback(async ({ silencioso = false } = {}) => {
    if (!sessaoRef.current || emCarga.current) return;
    emCarga.current = true;
    if (!silencioso) setCarga((c) => (c === 'pronto' ? c : 'carregando'));
    try {
      const { atual, anterior } = doisMeses();
      const [loja, clientes, mes, mesAnt, ins, produtos] = await Promise.all([
        api.lerLoja(), api.listarClientes(), api.resumoDoMes(atual.ano, atual.mes),
        api.resumoDoMes(anterior.ano, anterior.mes), api.insights(), api.listarProdutos(),
      ]);
      setDados({
        codigo: loja.codigo,
        config: { loja: loja.nome ?? '', pix: loja.pix ?? '' },
        clientes: clientes.map(adaptarCliente),
        produtos,
        mes: adaptarMes(mes),
        mesAnterior: adaptarMes(mesAnt),
        insights: adaptarInsights(ins),
      });
      setErro(null);
      setCarga('pronto');
    } catch (e) {
      if (e.status === 401) return; // o login venceu: a tela de entrada aparece sozinha
      setErro(e);
      setCarga((c) => (c === 'pronto' ? c : 'erro'));
    } finally {
      emCarga.current = false;
    }
  }, []);

  // carrega ao entrar e mantém atualizado: ao voltar para a aba, ao reconectar e a cada minuto
  useEffect(() => {
    if (!sessao) return undefined;
    recarregar();
    const quandoVolta = () => { if (document.visibilityState === 'visible') recarregar({ silencioso: true }); };
    const intervalo = setInterval(() => recarregar({ silencioso: true }), ATUALIZAR_A_CADA);
    document.addEventListener('visibilitychange', quandoVolta);
    window.addEventListener('online', quandoVolta);
    return () => { clearInterval(intervalo); document.removeEventListener('visibilitychange', quandoVolta); window.removeEventListener('online', quandoVolta); };
  }, [sessao, recarregar]);

  const avisar = useCallback((msg, desfazer) => setToast({ id: novoId(), msg, desfazer: desfazer ?? null }), []);
  const fecharToast = useCallback(() => setToast(null), []); // estável: não reinicia o timer do toast

  /** Mostra o aviso com "Desfazer" (que apaga o que foi criado e recarrega). */
  const comDesfazer = (msg, desfazer) => avisar(msg, async () => {
    try { await desfazer(); await recarregar({ silencioso: true }); avisar('Desfeito'); } catch (e) { avisar(e.message); }
  });

  // ---------- Entrada e saída ----------
  const entrar = async ({ codigo, pin }) => {
    const r = await api.entrar({ codigo: codigo.trim().toUpperCase(), pin });
    api.guardarSessao({ codigo: r.codigo, access: r.access, refresh: r.refresh });
  };

  /** Cria a loja, mas só entra de fato quando a pessoa confirmar (antes ela vê o código para anotar). */
  const criarLoja = async ({ pin, nome, pix }) => api.criarLoja({ pin, nome: nome || undefined, pix: pix || undefined });
  const aceitarLoja = (r) => api.guardarSessao({ codigo: r.codigo, access: r.access, refresh: r.refresh });

  const sair = () => api.guardarSessao(null);

  // ---------- Ações ----------
  const anotarFiado = async ({ nome, valor, descricao }) => {
    let cliente = acharCliente(dados.clientes, nome);
    let novo = false;
    if (!cliente) { cliente = await api.criarCliente({ nome: capitaliza(nome) }); novo = true; }
    const l = await api.criarLancamento({ tipo: 'fiado', valor, clienteId: cliente.id, descricao: descricao || undefined });
    await recarregar({ silencioso: true });
    comDesfazer(`Anotado: ${fmt(valor)} para ${cliente.nome}`, async () => {
      await api.apagarLancamento(l.id);
      if (novo) await api.apagarCliente(cliente.id);
    });
  };

  const registrarPagamento = async ({ cliente, valor }) => {
    const l = await api.criarLancamento({ tipo: 'pagamento', valor, clienteId: cliente.id });
    await recarregar({ silencioso: true });
    comDesfazer(`Recebido ${fmt(valor)} de ${cliente.nome}`, () => api.apagarLancamento(l.id));
  };

  const registrarAvista = async ({ valor, descricao }) => {
    const l = await api.criarLancamento({ tipo: 'avista', valor, descricao: descricao || undefined });
    await recarregar({ silencioso: true });
    comDesfazer(`Venda à vista: ${fmt(valor)}`, () => api.apagarLancamento(l.id));
  };

  const definirTelefone = async (clienteId, telefone) => {
    const antes = dados.clientes.find((c) => c.id === clienteId);
    try {
      await api.salvarCliente(clienteId, { telefone });
      await recarregar({ silencioso: true });
      comDesfazer('Telefone salvo', () => api.salvarCliente(clienteId, { telefone: antes?.telefone ?? '' }));
    } catch (e) { avisar(e.message); }
  };

  const salvarConfig = async ({ loja, pix }) => {
    try {
      await api.salvarLoja({ nome: loja, pix });
      await recarregar({ silencioso: true });
      avisar('Ajustes salvos');
    } catch (e) { avisar(e.message); }
  };

  // ---------- Tabela de preços ----------
  /** Cria (sem id) ou altera (com id) um produto. Erros sobem para o formulário mostrar. */
  const salvarProduto = async ({ id, nome, variante, preco }) => {
    if (id) await api.salvarProduto(id, { nome, variante, preco });
    else await api.criarProduto({ nome, variante, preco });
    await recarregar({ silencioso: true });
    avisar(id ? 'Preço salvo' : `${nome} entrou na tabela`);
  };

  const apagarProduto = async (p) => {
    try {
      await api.apagarProduto(p.id);
      await recarregar({ silencioso: true });
      comDesfazer(`${p.nome} saiu da tabela`, () => api.criarProduto({ nome: p.nome, variante: p.variante, preco: p.preco }));
    } catch (e) { avisar(e.message); }
  };

  /** Salva as linhas revisadas da planilha. Devolve { criados, atualizados }. */
  const importarProdutos = async (itens) => {
    const r = await api.importarProdutos(itens);
    await recarregar({ silencioso: true });
    const partes = [];
    if (r.criados) partes.push(`${r.criados} ${r.criados === 1 ? 'produto novo' : 'produtos novos'}`);
    if (r.atualizados) partes.push(`${r.atualizados} ${r.atualizados === 1 ? 'preço trocado' : 'preços trocados'}`);
    avisar(partes.length ? `Tabela salva: ${partes.join(' e ')}` : 'A tabela já estava assim');
    return r;
  };

  /** Cria clientes e lançamentos de demonstração (os mesmos dados de exemplo de antes). */
  const carregarExemplo = async () => {
    try {
      avisar('Carregando dados de exemplo…');
      const ex = dadosExemplo();
      const ids = new Map();
      for (const c of ex.clientes) {
        const criado = await api.criarCliente({ nome: c.nome, telefone: c.telefone || undefined });
        ids.set(c.id, criado.id);
      }
      const lancs = ex.lancamentos.slice().sort((a, b) => a.data - b.data);
      for (let i = 0; i < lancs.length; i += 6) {
        await Promise.all(lancs.slice(i, i + 6).map((l) => api.criarLancamento({
          tipo: l.tipo, valor: l.valor, clienteId: l.clienteId ? ids.get(l.clienteId) : undefined,
          descricao: l.descricao || undefined, data: new Date(l.data).toISOString(),
        })));
      }
      if (ex.loja && !dados.config.loja) await api.salvarLoja({ nome: ex.loja });
      await recarregar({ silencioso: true });
      avisar('Dados de exemplo carregados');
    } catch (e) { avisar(e.message); }
  };

  // ---------- Leituras sob demanda (telas Cliente e Agenda) ----------
  const buscarExtrato = useCallback(async (id) => adaptarExtrato(await api.extratoDoCliente(id)), []);
  const buscarMes = useCallback(async (ano, mes0) => adaptarMes(await api.resumoDoMes(ano, mes0 + 1)), []);

  return {
    sessao, dados, carga, erro, toast, fecharToast,
    entrar, criarLoja, aceitarLoja, sair, recarregar,
    anotarFiado, registrarPagamento, registrarAvista, definirTelefone, salvarConfig, carregarExemplo,
    salvarProduto, apagarProduto, importarProdutos,
    buscarExtrato, buscarMes,
  };
}
