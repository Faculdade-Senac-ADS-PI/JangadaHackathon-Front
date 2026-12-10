import { nomeDaFaixa } from '../lib/crm.js';

/** Situação do cliente: um ponto de cor e a palavra (nunca só a cor). */
export default function Faixa({ id }) {
  return <span className={'faixa faixa-' + id}>{nomeDaFaixa(id)}</span>;
}
