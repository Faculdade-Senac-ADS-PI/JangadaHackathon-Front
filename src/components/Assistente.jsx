import { fmt } from '../lib/formato.js';
import { ir } from '../hooks/useRota.js';
import Icone from './Icone.jsx';

// Cartão "Assistente": diz em palavras simples quem cobrar hoje e por quê.
// Os dados vêm do backend (GET /assistente/insights): regras fixas, sem IA.
const RISCOS = { cobrar_ja: 'alto', atencao: 'atencao', bom_pagador: 'bom' };

export default function Assistente({ dados }) {
  const ins = dados.insights;
  const lista = ins?.cobrarHoje?.slice(0, 3) ?? [];
  if (lista.length === 0) return null;
  const frase = ins.resumoMes?.frase;

  return (
    <section className="assistente" aria-label="Assistente">
      <header>
        <Icone nome="estrela" />
        <h2>Quem cobrar hoje</h2>
      </header>
      <ol>
        {lista.map((c, i) => {
          return (
            <li key={c.clienteId} style={{ '--i': i }}>
              <button className="btn-link" style={{ padding: 0, minHeight: 0, textDecoration: 'none', flex: 1, color: 'inherit' }} onClick={() => ir('c/' + c.clienteId)}>
                <span className="quem">
                  <b>{c.nome} · {fmt(c.saldo)}</b>
                  <small>{c.porque}</small>
                </span>
              </button>
              <span className={'risco ' + (RISCOS[c.risco] ?? 'bom')}>{c.rotuloRisco}</span>
            </li>
          );
        })}
      </ol>
      {frase && <p className="resumo">{frase}</p>}
    </section>
  );
}
