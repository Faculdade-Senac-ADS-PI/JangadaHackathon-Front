// Dados de demonstração (a "Mercearia Exemplo"): clientes com fiados antigos e vendas à vista dos últimos 40 dias.
// O app envia isto para a API, que calcula saldos, FIFO e relatórios (ver backend).
import { DIA, novoId } from './formato.js';

const PESSOAS = [
  ['Dona Maria', '85988887777', [[40, 'fiado', 2350, 'Arroz, feijão'], [33, 'fiado', 1200, 'Pão e leite'], [20, 'pagamento', 1500]]],
  ['Seu Zé da Oficina', '', [[12, 'fiado', 4500, 'Botijão (parte)'], [5, 'fiado', 890, 'Café']]],
  ['Carla', '85999990000', [[9, 'fiado', 1800, 'Frios'], [3, 'pagamento', 1800]]],
  ['Pedrinho', '', [[2, 'fiado', 650, 'Refrigerante'], [0, 'fiado', 300, 'Bombom']]],
  ['Tia Lúcia', '85977776666', [[35, 'fiado', 6000, 'Compras do mês'], [6, 'pagamento', 2000]]],
];

const DIAS_DE_VENDA = [0, 0, 1, 1, 2, 3, 3, 5, 6, 6, 8, 9, 12, 13, 15, 19, 22, 26, 29, 33, 36, 40];

/** { loja, clientes: [{ id, nome, telefone }], lancamentos: [{ clienteId, tipo, valor, descricao, data }] } (data em ms). */
export function dadosExemplo(agora = Date.now()) {
  const clientes = [];
  const lancamentos = [];
  for (const [nome, telefone, lancs] of PESSOAS) {
    const id = novoId();
    clientes.push({ id, nome, telefone });
    for (const [dias, tipo, valor, descricao = ''] of lancs) {
      lancamentos.push({ clienteId: id, tipo, valor, descricao, data: agora - dias * DIA - 3600000 });
    }
  }
  for (const dias of DIAS_DE_VENDA) {
    const valor = 800 + Math.round(((dias * 7919 + lancamentos.length * 104729) % 6200) / 50) * 50; // múltiplos de R$ 0,50
    lancamentos.push({ clienteId: '', tipo: 'avista', valor, descricao: '', data: agora - dias * DIA - 7200000 - (lancamentos.length % 5) * 900000 });
  }
  return { loja: 'Mercearia Exemplo', clientes, lancamentos };
}
