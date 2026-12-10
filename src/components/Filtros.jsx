/** Botões para filtrar a lista de clientes. Cada um mostra quantos clientes tem. */
export const FILTROS = [
  { id: 'todos', nome: 'Todos', conta: () => true },
  { id: 'devendo', nome: 'Devendo', conta: (c) => c.saldo > 0 },
  { id: 'atrasado', nome: 'Cobrar já', conta: (c) => c.faixa === 'atrasado' },
  { id: 'quitado', nome: 'Tudo pago', conta: (c) => c.faixa === 'quitado' },
];

export default function Filtros({ lista, ativo, onEscolher }) {
  return (
    <div className="filtros" role="group" aria-label="Filtrar clientes">
      {FILTROS.map((f) => (
        <button key={f.id} className={'filtro' + (ativo === f.id ? ' ativo' : '')} onClick={() => onEscolher(f.id)} aria-pressed={ativo === f.id}>
          {f.nome} <span className="num">{lista.filter(f.conta).length}</span>
        </button>
      ))}
    </div>
  );
}

/** Um cliente passa no filtro? (as faixas do funil também funcionam como filtro) */
export function passaNoFiltro(c, filtro) {
  if (filtro === 'todos') return true;
  if (filtro === 'devendo') return c.saldo > 0;
  return c.faixa === filtro;
}
