// Cliente HTTP da API Java (/api/v1). O app é sempre online: o servidor é a fonte única dos dados.
// Em dev o Vite redireciona /api para o backend (localhost:8000); em produção use VITE_API_URL.
const BASE = import.meta.env?.VITE_API_URL ?? '/api/v1';
const CHAVE = 'caderneta.sessao';

// ---------- Sessão (código da loja + tokens) ----------
let sessao = lerSessao();
const ouvintes = new Set();

function lerSessao() {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE));
    return s?.access && s?.refresh ? s : null;
  } catch { return null; }
}

export const obterSessao = () => sessao;

export function guardarSessao(nova) {
  sessao = nova;
  if (nova) localStorage.setItem(CHAVE, JSON.stringify(nova));
  else localStorage.removeItem(CHAVE);
  ouvintes.forEach((f) => f(nova));
}

/** Avisa quando a sessão muda (entrou, saiu ou o login venceu). */
export function aoMudarSessao(f) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

// ---------- Requisições ----------
const paraSnake = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)
  .map(([k, v]) => [k.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase()), v]));

/** snake_case -> camelCase, em objetos e listas aninhados. */
export function paraCamel(x) {
  if (Array.isArray(x)) return x.map(paraCamel);
  if (x && typeof x === 'object') {
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), paraCamel(v)]));
  }
  return x;
}

/** O backend explica o erro de validação em "detalhes" ({ campo: [mensagens] }): mostra a primeira mensagem. */
export function motivoDe(detalhes) {
  if (!detalhes || typeof detalhes !== 'object') return null;
  const primeira = Object.values(detalhes).flat().find((m) => typeof m === 'string');
  return primeira ?? null;
}

function erroDe(status, corpo) {
  // 400 sem corpo JSON não vem do app: o servidor recusou o pedido antes (ex.: cabeçalhos grandes demais)
  const semCorpo = status === 400 && !corpo ? 'O servidor não aceitou o pedido. Tente limpar os cookies do site e recarregar.' : null;
  const e = new Error(motivoDe(corpo?.detalhes) || corpo?.mensagem || semCorpo || (status === 0 ? 'Sem conexão com a internet.' : `Erro ${status}`));
  e.status = status;
  e.detalhes = corpo?.detalhes;
  return e;
}

async function enviar(caminho, { metodo = 'GET', corpo, autenticar = true, token } = {}) {
  const cab = { Accept: 'application/json' };
  if (corpo !== undefined) cab['Content-Type'] = 'application/json';
  const t = token ?? (autenticar ? sessao?.access : null);
  if (t) cab.Authorization = `Bearer ${t}`;
  let r;
  try {
    r = await fetch(BASE + caminho, { method: metodo, headers: cab, body: corpo === undefined ? undefined : JSON.stringify(paraSnake(corpo)) });
  } catch {
    throw erroDe(0); // sem internet ou servidor fora do ar
  }
  const dados = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw erroDe(r.status, dados);
  return dados;
}

let renovando = null;

/** Troca o refresh por um novo par de tokens. Várias chamadas ao mesmo tempo dividem a mesma renovação. */
function renovar() {
  if (!renovando) {
    renovando = enviar('/auth/refresh', { metodo: 'POST', corpo: { refresh: sessao.refresh }, autenticar: false })
      .then((t) => { guardarSessao({ ...sessao, access: t.access, refresh: t.refresh }); })
      .finally(() => { renovando = null; });
  }
  return renovando;
}

async function pedir(caminho, opcoes) {
  try {
    return await enviar(caminho, opcoes);
  } catch (e) {
    // login vencido: tenta renovar uma vez; se não der, volta para a tela de entrada
    if (e.status === 401 && sessao?.refresh && opcoes?.autenticar !== false) {
      try {
        await renovar();
      } catch (e2) {
        if (e2.status === 0) throw e2;
        guardarSessao(null);
        throw e;
      }
      return enviar(caminho, opcoes);
    }
    throw e;
  }
}

// ---------- Rotas ----------
export const criarLoja = ({ pin, nome, pix }) => enviar('/auth/lojas', { metodo: 'POST', corpo: { pin, nome, pix }, autenticar: false }).then(paraCamel);
export const entrar = ({ codigo, pin }) => enviar('/auth/login', { metodo: 'POST', corpo: { codigo, pin }, autenticar: false }).then(paraCamel);

export const lerLoja = () => pedir('/loja').then(paraCamel);
export const salvarLoja = ({ nome, pix }) => pedir('/loja', { metodo: 'PUT', corpo: { nome, pix } }).then(paraCamel);

export const listarClientes = () => pedir('/clientes').then(paraCamel);
export const criarCliente = ({ nome, telefone }) => pedir('/clientes', { metodo: 'POST', corpo: { nome, telefone } }).then(paraCamel);
export const salvarCliente = (id, { nome, telefone }) => pedir(`/clientes/${id}`, { metodo: 'PUT', corpo: { nome, telefone } }).then(paraCamel);
export const apagarCliente = (id) => pedir(`/clientes/${id}`, { metodo: 'DELETE' });
export const extratoDoCliente = (id) => pedir(`/clientes/${id}/lancamentos`).then(paraCamel);

export const criarLancamento = ({ tipo, valor, clienteId, descricao, data }) =>
  pedir('/lancamentos', { metodo: 'POST', corpo: { tipo, valor, clienteId, descricao, data } }).then(paraCamel);
export const apagarLancamento = (id) => pedir(`/lancamentos/${id}`, { metodo: 'DELETE' });

export const listarProdutos = () => pedir('/produtos').then(paraCamel);
export const criarProduto = ({ nome, variante, preco }) => pedir('/produtos', { metodo: 'POST', corpo: { nome, variante, preco } }).then(paraCamel);
export const salvarProduto = (id, { nome, variante, preco }) => pedir(`/produtos/${id}`, { metodo: 'PUT', corpo: { nome, variante, preco } }).then(paraCamel);
export const apagarProduto = (id) => pedir(`/produtos/${id}`, { metodo: 'DELETE' });
export const importarProdutos = (itens) => pedir('/produtos/importar', { metodo: 'POST', corpo: { itens } }).then(paraCamel);

export const resumoDoMes = (ano, mes) => pedir(`/relatorios/mes?ano=${ano}&mes=${mes}`).then(paraCamel);
export const insights = () => pedir('/assistente/insights').then(paraCamel);
