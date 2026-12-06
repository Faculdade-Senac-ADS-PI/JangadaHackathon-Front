import { fmt, fmtData } from './formato.js';

export const soDigitos = (s) => String(s || '').replace(/\D/g, '');

/** Número no formato do wa.me: 55 + DDD + número. */
export function telefoneWhats(tel) {
  const d = soDigitos(tel);
  return d.length === 10 || d.length === 11 ? '55' + d : d;
}

/** "Tia Lúcia" fica "Tia Lúcia"; "Carla Souza" fica "Carla". */
export function comoChamar(nome) {
  const partes = nome.trim().split(/\s+/);
  const titulo = /^(tia|tio|dona|seu|sr\.?|sra\.?|dr\.?|dra\.?)$/i.test(partes[0]);
  return partes.slice(0, titulo ? 2 : 1).join(' ');
}

export function mensagemCobranca({ nome, saldo, desde, loja, pix }) {
  return `Olá, ${comoChamar(nome)}! Tudo bem?${loja ? ` Aqui é da ${loja}.` : ''}\n`
    + `Passando só pra lembrar do saldo na caderneta: *${fmt(saldo)}* (desde ${fmtData(desde)}).`
    + `${pix ? `\nSe preferir, pode pagar no Pix: ${pix}` : ''}\nQualquer dúvida é só falar. Obrigado! 🙏`;
}

export const linkWhats = (telefone, texto) => `https://wa.me/${telefoneWhats(telefone)}?text=${encodeURIComponent(texto)}`;
