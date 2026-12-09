import { useState } from 'react';

export default function TelaAjustes({ cad }) {
  const { dados } = cad;
  const [loja, setLoja] = useState(dados.config.loja);
  const [pix, setPix] = useState(dados.config.pix);

  const salvar = (e) => {
    e.preventDefault();
    cad.salvarConfig({ loja: loja.trim(), pix: pix.trim() });
  };

  return (
    <section>
      <form className="form" onSubmit={salvar}>
        <label>Nome do seu comércio
          <input type="text" value={loja} onChange={(e) => setLoja(e.target.value)} placeholder="Ex.: Mercearia do Seu João" maxLength={60} />
        </label>
        <label>Sua chave Pix (vai na mensagem de cobrança)
          <input type="text" value={pix} onChange={(e) => setPix(e.target.value)} placeholder="CPF, telefone, e-mail…" maxLength={80} />
        </label>
        <button className="btn btn-fiado" type="submit">Salvar</button>
      </form>

      <h2 className="secao">Sua caderneta</h2>
      <div className="cartao">
        <p>Código da loja: <strong className="codigo">{dados.codigo ?? '—'}</strong></p>
        <p className="sub">Para usar a caderneta em outro celular, entre com este código e o seu PIN. Os dados ficam guardados na nuvem.</p>
      </div>

      <div className="pilha" style={{ marginTop: 24 }}>
        <button className="btn btn-claro" onClick={() => { if (window.confirm('Sair desta caderneta neste celular? Os dados continuam guardados.')) cad.sair(); }}>
          Sair deste celular
        </button>
      </div>
    </section>
  );
}
