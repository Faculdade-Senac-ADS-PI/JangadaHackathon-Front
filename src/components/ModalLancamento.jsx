import Icone from './Icone.jsx';
import { useEffect, useRef, useState } from 'react';
import { acharCliente } from '../hooks/useCaderneta.js';
import { fmt, parseValor, valorParaCampo, capitaliza } from '../lib/formato.js';
import { interpretarFala } from '../lib/voz.js';
import { interpretarCompra, rotuloProduto, totalItens, descreverItens } from '../lib/precos.js';

const Reconhecimento = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

const TITULOS = { fiado: 'Anotar fiado', recebi: 'Recebi pagamento', avista: 'Vendi à vista' };

export default function ModalLancamento({ modo: modoInicial, cliente, dados, fechar, anotarFiado, registrarPagamento, registrarAvista }) {
  const [modo, setModo] = useState(modoInicial);
  const fiado = modo === 'fiado';
  const avista = modo === 'avista';
  const dialogo = useRef(null);
  const rec = useRef(null);
  const campoNome = useRef(null);
  const campoValor = useRef(null);
  const [nome, setNome] = useState(cliente?.nome ?? '');
  const [valor, setValor] = useState('');
  const [descricao, setDescricao] = useState('');
  const [erro, setErro] = useState('');
  const [semDivida, setSemDivida] = useState(null); // nome de quem não deve, para oferecer o fiado
  const [enviando, setEnviando] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const [statusVoz, setStatusVoz] = useState('');
  const [itens, setItens] = useState([]); // [{ qtd, produto, opcoes? }] da tabela de preços
  const [extras, setExtras] = useState([]); // o que foi falado mas não está na tabela
  const [escolhendo, setEscolhendo] = useState('');
  const produtos = dados.produtos ?? [];
  const usaTabela = (fiado || avista) && produtos.length > 0;

  useEffect(() => {
    if (dialogo.current && !dialogo.current.open) dialogo.current.showModal();
    (cliente || avista ? campoValor : campoNome).current?.focus();
    return () => rec.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const opcoes = fiado ? dados.clientes : dados.clientes.filter((c) => c.saldo > 0);
  const clienteDigitado = acharCliente(dados.clientes, nome);
  const saldo = clienteDigitado ? clienteDigitado.saldo : 0;

  /** Troca a lista de produtos e já atualiza o valor e a descrição com a soma. */
  const aplicarItens = (novos, novosExtras = extras) => {
    setItens(novos);
    setExtras(novosExtras);
    setErro('');
    const total = totalItens(novos);
    setValor(total > 0 ? valorParaCampo(total) : '');
    setDescricao(descreverItens(novos, novosExtras));
  };

  const adicionarProduto = (texto) => {
    setEscolhendo(texto);
    const p = produtos.find((x) => rotuloProduto(x) === texto);
    if (!p) return;
    const i = itens.findIndex((x) => x.produto?.id === p.id);
    aplicarItens(i >= 0 ? itens.map((x, n) => (n === i ? { ...x, qtd: x.qtd + 1 } : x)) : [...itens, { qtd: 1, produto: p }]);
    setEscolhendo('');
  };
  const mudarQtd = (n, delta) => aplicarItens(itens.flatMap((x, k) => {
    if (k !== n) return [x];
    const qtd = x.qtd + delta;
    return qtd > 0 ? [{ ...x, qtd }] : [];
  }));
  const escolherVariante = (n, p) => aplicarItens(itens.map((x, k) => (k === n ? { qtd: x.qtd, produto: p } : x)));

  const somar = (reais) => setValor(valorParaCampo((parseValor(valor) || 0) + reais * 100));

  const enviar = async (e) => {
    e.preventDefault();
    if (enviando) return;
    const centavos = parseValor(valor);
    if (!avista && !nome.trim()) return setErro('Coloque o nome do cliente.');
    const pendente = itens.find((x) => !x.produto);
    if (pendente) return setErro(`Escolha o tamanho de ${pendente.termo}.`);
    if (!(centavos > 0)) return setErro('Coloque um valor maior que zero.');
    if (centavos > 100_000_000) return setErro('Valor alto demais. Confira.');
    if (!avista && !fiado) {
      if (!clienteDigitado || saldo <= 0) return setSemDivida(clienteDigitado ? clienteDigitado.nome : capitaliza(nome));
      if (centavos > saldo) return setErro(`É mais do que deve (${fmt(saldo)}).`);
    }
    setEnviando(true);
    try {
      if (avista) await registrarAvista({ valor: centavos, descricao: descricao.trim() });
      else if (fiado) await anotarFiado({ nome: nome.trim(), valor: centavos, descricao: descricao.trim() });
      else await registrarPagamento({ cliente: clienteDigitado, valor: centavos });
      dialogo.current?.close();
    } catch (err) {
      setErro(err.status === 0 ? 'Sem internet. Tente de novo.' : (err.message || 'Não foi possível salvar.'));
    } finally {
      setEnviando(false);
    }
  };

  // "Recebi" de quem não deve: troca para "Anotar fiado" já com o nome, sem precisar digitar de novo
  const irParaFiado = () => {
    setModo('fiado');
    setNome(semDivida);
    setValor('');
    setSemDivida(null);
    setErro('');
    setTimeout(() => campoValor.current?.focus(), 0);
  };

  const falar = () => {
    if (rec.current) { rec.current.abort(); return; }
    const r = new Reconhecimento();
    r.lang = 'pt-BR';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (ev) => {
      const fala = ev.results[0][0].transcript;
      // com tabela de preços: "Maria, 2 arroz e 1 leite" vira a lista de produtos com a soma
      const compra = interpretarCompra(fala, produtos);
      if (compra) {
        const existente = compra.nome && acharCliente(dados.clientes, compra.nome);
        if (compra.nome) setNome(existente ? existente.nome : compra.nome);
        aplicarItens(compra.itens, compra.naoAchados);
        const falta = compra.itens.find((x) => !x.produto);
        setStatusVoz(`Entendi: “${fala}”. ` + (falta ? `Escolha o tamanho de ${falta.termo}.` : 'Confira a conta e toque em Anotar.'));
        return;
      }
      const p = interpretarFala(fala);
      const existente = p.nome && acharCliente(dados.clientes, p.nome);
      setNome(existente ? existente.nome : p.nome);
      if (p.valor > 0) setValor(valorParaCampo(p.valor));
      setDescricao(p.descricao);
      setStatusVoz(`Entendi: “${fala}”. Confira e toque em Anotar.`);
    };
    r.onerror = (ev) => setStatusVoz(ev.error === 'not-allowed'
      ? 'Sem permissão para o microfone. Pode digitar.'
      : 'Não deu para ouvir. Tente de novo ou digite.');
    r.onend = () => { rec.current = null; setOuvindo(false); };
    rec.current = r;
    setOuvindo(true);
    setStatusVoz(produtos.length ? 'Ouvindo… fale o nome e o que levou.' : 'Ouvindo… fale o nome, o valor e o que levou.');
    r.start();
  };

  return (
    <dialog ref={dialogo} onClose={fechar}>
      <form className="form" onSubmit={enviar}>
        <h2>{TITULOS[modo]}</h2>

        {fiado && Reconhecimento && (
          <button type="button" className={'btn btn-voz' + (ouvindo ? ' ouvindo' : '')} onClick={falar}>
            <Icone nome="mic" /> {ouvindo ? 'Estou ouvindo… toque para parar' : produtos.length ? 'Toque e fale: “Maria, 2 arroz e 1 leite”' : 'Toque e fale: “Maria, 15 reais, pão”'}
          </button>
        )}
        {statusVoz && <p className="sub centro" aria-live="polite">{statusVoz}</p>}

        {!avista && (
        <label>Cliente
          <input
            list="dl-clientes" type="text" autoComplete="off" maxLength={50} placeholder="Nome ou apelido"
            value={nome} onChange={(e) => { setNome(e.target.value); setErro(''); setSemDivida(null); }} ref={campoNome}
          />
          <datalist id="dl-clientes">{opcoes.map((c) => <option key={c.id} value={c.nome} />)}</datalist>
        </label>
        )}

        {usaTabela && (
          <div className="itens-compra">
            <label>Produtos da tabela
              <input list="dl-produtos" type="text" autoComplete="off" placeholder="Escolha para somar: arroz, leite…"
                value={escolhendo} onChange={(e) => adicionarProduto(e.target.value)} />
              <datalist id="dl-produtos">{produtos.map((p) => <option key={p.id} value={rotuloProduto(p)}>{fmt(p.preco)}</option>)}</datalist>
            </label>
            {itens.map((x, n) => (
              <div className="item-compra" key={(x.produto?.id ?? x.termo) + n}>
                {x.produto ? (
                  <span>{rotuloProduto(x.produto)}<small>{x.qtd} × {fmt(x.produto.preco)} = {fmt(Math.round(x.qtd * x.produto.preco))}</small></span>
                ) : (
                  <span>{x.qtd} × {x.termo}: qual?
                    <span className="escolha-variante">
                      {x.opcoes.map((p) => (
                        <button type="button" key={p.id} onClick={() => escolherVariante(n, p)}>{p.variante || p.nome} · {fmt(p.preco)}</button>
                      ))}
                    </span>
                  </span>
                )}
                <span className="qtd">
                  <button type="button" aria-label={`Menos um ${x.produto ? rotuloProduto(x.produto) : x.termo}`} onClick={() => mudarQtd(n, -1)}>−</button>
                  <button type="button" aria-label={`Mais um ${x.produto ? rotuloProduto(x.produto) : x.termo}`} onClick={() => mudarQtd(n, 1)}>+</button>
                </span>
              </div>
            ))}
            {extras.length > 0 && <p className="sub">Fora da tabela: {extras.join(', ')}. Some o valor no campo abaixo.</p>}
          </div>
        )}

        <label>Valor (R$)
          <input
            type="text" inputMode="decimal" placeholder="0,00" className="valor-grande"
            value={valor} onChange={(e) => { setValor(e.target.value); setErro(''); }} ref={campoValor}
          />
        </label>

        <div className="chips">
          {[2, 5, 10, 20, 50].map((v) => <button type="button" key={v} onClick={() => somar(v)}>+{v}</button>)}
          {!fiado && saldo > 0 && (
            <button type="button" className="chip-tudo" onClick={() => setValor(valorParaCampo(saldo))}>
              Pagou tudo ({fmt(saldo)})
            </button>
          )}
        </div>

        {(fiado || avista) && (
          <label>{avista ? 'O que vendeu (opcional)' : 'O que levou (opcional)'}
            <input type="text" maxLength={80} placeholder="Pão, leite…" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          </label>
        )}

        {semDivida ? (
          <div className="aviso" role="alert">
            <p><b>{semDivida}</b> ainda não deve nada.</p>
            <p className="sub">Para anotar uma compra, use o fiado.</p>
            <button type="button" className="btn btn-fiado" onClick={irParaFiado}><Icone nome="mais" />Anotar fiado para {semDivida}</button>
          </div>
        ) : (
          <p className="erro" aria-live="assertive">{erro}</p>
        )}
        <div className="acoes-modal">
          <button type="button" className="btn btn-claro" onClick={() => dialogo.current?.close()}>Cancelar</button>
          <button type="submit" disabled={enviando} className="btn">{enviando ? 'Salvando…' : fiado ? 'Anotar' : 'Registrar'}</button>
        </div>
      </form>
    </dialog>
  );
}
