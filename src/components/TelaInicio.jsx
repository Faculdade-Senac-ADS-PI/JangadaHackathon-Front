import { useMemo, useState } from 'react';
import { normal } from '../lib/formato.js';
import { funil, kpis, atividadeRecente, vendasPorDia } from '../lib/crm.js';
import { cobrarPeloWhats } from '../lib/cobranca.js';
import { useDesktop } from '../hooks/useDesktop.js';
import { passaNoFiltro } from './Filtros.jsx';
import InicioMobile from './InicioMobile.jsx';
import InicioDesktop from './InicioDesktop.jsx';

/** Home: reúne os dados (carteira de clientes) e escolhe o layout, celular ou computador. */
export default function TelaInicio({ dados, abrir, carregarExemplo, definirTelefone }) {
  const desktop = useDesktop();
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('todos');

  const base = dados.clientes; // já com saldo, desde e faixa (vêm prontos da API)
  const k = useMemo(() => kpis(base, dados), [base, dados]);
  const faixas = useMemo(() => funil(base), [base]);
  const atividade = useMemo(() => atividadeRecente(dados, desktop ? 8 : 5), [dados, desktop]);
  const vendas = useMemo(() => vendasPorDia(dados), [dados]);

  const q = normal(busca);
  const filtrada = useMemo(() => base
    .filter((c) => passaNoFiltro(c, filtro) && (!q || normal(c.nome).includes(q)))
    .sort((a, b) => (b.saldo > 0) - (a.saldo > 0)
      || (a.desde ?? Infinity) - (b.desde ?? Infinity)
      || b.ultimo - a.ultimo), [base, filtro, q]);

  const cobrar = (c) => cobrarPeloWhats({ cliente: c, saldo: c.saldo, desde: c.desde, config: dados.config, definirTelefone });

  const props = {
    dados, abrir, carregarExemplo, base, k, faixas, atividade, vendas, filtrada, cobrar,
    busca, setBusca, filtro, setFiltro,
    vazio: base.length === 0 && dados.mes.dias.length === 0 && dados.mesAnterior.dias.length === 0,
  };
  return desktop ? <InicioDesktop {...props} /> : <InicioMobile {...props} />;
}
