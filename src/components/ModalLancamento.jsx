import { useEffect, useRef, useState } from 'react';
import { buscarClientePorNome, clientesAtivos, clientesComSituacao, situacao } from '../lib/dominio.js';
import { fmt, parseValor, valorParaCampo } from '../lib/formato.js';
import { interpretarFala } from '../lib/voz.js';

const Reconhecimento = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

export default function ModalLancamento({ modo, cliente, dados, fechar, anotarFiado, registrarPagamento }) {
  const fiado = modo === 'fiado';
  const dialogo = useRef(null);
  const rec = useRef(null);
  const campoNome = useRef(null);
  const campoValor = useRef(null);
  const [nome, setNome] = useState(cliente?.nome ?? '');
  const [valor, setValor] = useState('');
  const [descricao, setDescricao] = useState('');
  const [erro, setErro] = useState('');
  const [ouvindo, setOuvindo] = useState(false);
  const [statusVoz, setStatusVoz] = useState('');

  useEffect(() => {
    if (dialogo.current && !dialogo.current.open) dialogo.current.showModal();
    (cliente ? campoValor : campoNome).current?.focus();
    return () => rec.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const opcoes = fiado ? clientesAtivos(dados) : clientesComSituacao(dados).filter((c) => c.saldo > 0);
  const clienteDigitado = buscarClientePorNome(dados, nome);
  const saldo = clienteDigitado ? situacao(dados, clienteDigitado.id).saldo : 0;

  const somar = (reais) => setValor(valorParaCampo((parseValor(valor) || 0) + reais * 100));

  const enviar = (e) => {
    e.preventDefault();
    const centavos = parseValor(valor);
    if (!nome.trim()) return setErro('Coloque o nome do cliente.');
    if (!(centavos > 0)) return setErro('Coloque um valor maior que zero.');
    if (centavos > 100_000_000) return setErro('Valor alto demais. Confira.');
    if (fiado) {
      anotarFiado({ nome: nome.trim(), valor: centavos, descricao: descricao.trim() });
    } else {
      if (!clienteDigitado) return setErro('Esse cliente não está na caderneta.');
      if (saldo <= 0) return setErro(`${clienteDigitado.nome} não está devendo.`);
      if (centavos > saldo) return setErro(`É mais do que deve (${fmt(saldo)}).`);
      registrarPagamento({ cliente: clienteDigitado, valor: centavos });
    }
    dialogo.current?.close();
  };

  const falar = () => {
    if (rec.current) { rec.current.abort(); return; }
    const r = new Reconhecimento();
    r.lang = 'pt-BR';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (ev) => {
      const fala = ev.results[0][0].transcript;
      const p = interpretarFala(fala);
      const existente = p.nome && buscarClientePorNome(dados, p.nome);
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
    setStatusVoz('Ouvindo… fale o nome, o valor e o que levou.');
    r.start();
  };

  return (
    <dialog ref={dialogo} onClose={fechar}>
      <form className="form" onSubmit={enviar}>
        <h2>{fiado ? 'Anotar fiado' : 'Recebi pagamento'}</h2>

        {fiado && Reconhecimento && (
          <button type="button" className={'btn btn-voz' + (ouvindo ? ' ouvindo' : '')} onClick={falar}>
            🎤 {ouvindo ? 'Ouvindo… (toque para parar)' : 'Falar: “Maria, 15 reais, pão e leite”'}
          </button>
        )}
        {statusVoz && <p className="sub centro" aria-live="polite">{statusVoz}</p>}

        <label>Cliente
          <input
            list="dl-clientes" type="text" autoComplete="off" maxLength={50} placeholder="Nome ou apelido"
            value={nome} onChange={(e) => { setNome(e.target.value); setErro(''); }} ref={campoNome}
          />
          <datalist id="dl-clientes">{opcoes.map((c) => <option key={c.id} value={c.nome} />)}</datalist>
        </label>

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

        {fiado && (
          <label>O que levou (opcional)
            <input type="text" maxLength={80} placeholder="Pão, leite…" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          </label>
        )}

        <p className="erro" aria-live="assertive">{erro}</p>
        <div className="acoes-modal">
          <button type="button" className="btn btn-claro" onClick={() => dialogo.current?.close()}>Cancelar</button>
          <button type="submit" className={'btn ' + (fiado ? 'btn-fiado' : 'btn-recebi')}>{fiado ? 'Anotar' : 'Registrar'}</button>
        </div>
      </form>
    </dialog>
  );
}
