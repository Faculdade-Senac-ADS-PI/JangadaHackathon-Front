// Cobrança pelo WhatsApp, usada na tela do cliente e na tabela da home (desktop).
import { mensagemCobranca, linkWhats, soDigitos } from './whatsapp.js';

/** Pergunta o telefone. Devolve o texto, '' (vazio) ou null se a pessoa desistiu ou digitou errado. */
export function pedirTelefone(cliente) {
  const t = window.prompt(`Telefone (WhatsApp) de ${cliente.nome}, com DDD:`, cliente.telefone || '');
  if (t === null) return null;
  const d = soDigitos(t);
  if (d && d.length < 10) { window.alert('Telefone incompleto. Coloque o DDD + número.'); return null; }
  return t.trim();
}

/** Abre o WhatsApp com a mensagem pronta. Se faltar o telefone, pergunta e guarda. */
export function cobrarPeloWhats({ cliente, saldo, desde, config, definirTelefone }) {
  let telefone = cliente.telefone;
  if (!telefone) {
    telefone = pedirTelefone(cliente);
    if (telefone === null) return;
    if (telefone) definirTelefone(cliente.id, telefone);
  }
  const texto = mensagemCobranca({ nome: cliente.nome, saldo, desde, ...config });
  window.open(linkWhats(telefone, texto), '_blank', 'noopener');
}
