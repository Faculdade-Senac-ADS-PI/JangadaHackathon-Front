import { useState } from 'react';
import { fmtHora } from '../lib/formato.js';
import { ir } from '../hooks/useRota.js';

const TEXTO_SYNC = {
  parado: 'Aguardando…',
  sincronizando: 'Salvando na nuvem…',
  ok: 'Salvo na nuvem',
  offline: 'Sem conexão — salvo só neste celular. Envia sozinho quando a internet voltar.',
};

export default function TelaAjustes({ cad }) {
  const { dados, sync } = cad;
  const [loja, setLoja] = useState(dados.config.loja);
  const [pix, setPix] = useState(dados.config.pix);
  const [codigo, setCodigo] = useState('');
  const [erroCodigo, setErroCodigo] = useState('');

  const salvar = (e) => {
    e.preventDefault();
    cad.salvarConfig({ loja: loja.trim(), pix: pix.trim() });
  };

  const exportar = () => {
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `caderneta-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importar = async (e) => {
    const arq = e.target.files[0];
    e.target.value = '';
    if (!arq) return;
    try {
      const copia = JSON.parse(await arq.text());
      if (!Array.isArray(copia.clientes) || !Array.isArray(copia.lancamentos)) throw new Error();
      const n = copia.clientes.filter((c) => !c.removido).length;
      if (!window.confirm(`Restaurar cópia com ${n} clientes? Os dados atuais serão substituídos.`)) return;
      cad.restaurarBackup(copia);
      ir('');
    } catch {
      window.alert('Esse arquivo não é uma cópia válida da Caderneta.');
    }
  };

  const conectar = async (e) => {
    e.preventDefault();
    setErroCodigo('');
    const c = codigo.trim().toUpperCase();
    if (!/^[A-Z2-9]{6}$/.test(c)) { setErroCodigo('O código tem 6 letras/números.'); return; }
    if (c === dados.codigo) { setErroCodigo('Este celular já usa esse código.'); return; }
    if (!window.confirm(`Usar a loja ${c} neste celular? Os dados que estão aqui continuam guardados no código ${dados.codigo ?? '(ainda sem código)'}.`)) return;
    try {
      await cad.usarCodigo(c);
      setCodigo('');
      ir('');
    } catch (err) {
      setErroCodigo(err.status === 404 ? 'Não achamos uma loja com esse código.' : 'Sem conexão. Tente de novo com internet.');
    }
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

      <h2 className="secao">Nuvem</h2>
      <div className="cartao">
        <p className={'sync sync-' + sync.estado}>
          ● {TEXTO_SYNC[sync.estado]}{sync.estado === 'ok' && sync.em ? ` às ${fmtHora(sync.em)}` : ''}
        </p>
        <p>Código da sua loja: <strong className="codigo">{dados.codigo ?? '—'}</strong></p>
        <p className="sub">Para usar a mesma caderneta em outro celular, digite este código lá. Guarde-o: ele é a chave dos seus dados.</p>
        <form className="linha-codigo" onSubmit={conectar}>
          <input type="text" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} placeholder="Código de outro celular" maxLength={6} autoCapitalize="characters" />
          <button className="btn btn-claro" type="submit">Usar</button>
        </form>
        {erroCodigo && <p className="erro">{erroCodigo}</p>}
      </div>

      <h2 className="secao">Cópia em arquivo</h2>
      <div className="pilha">
        <button className="btn btn-claro" onClick={exportar}>⬇ Salvar cópia (backup)</button>
        <label className="btn btn-claro arquivo">⬆ Restaurar cópia
          <input type="file" accept="application/json,.json" hidden onChange={importar} />
        </label>
        <button className="btn btn-perigo" onClick={() => {
          if (window.confirm('Apagar TODOS os clientes e anotações? Dá para desfazer logo em seguida.')) { cad.apagarTudo(); ir(''); }
        }}>Apagar tudo</button>
      </div>
    </section>
  );
}
