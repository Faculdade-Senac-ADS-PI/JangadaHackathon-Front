import { useMemo, useRef, useState } from 'react';
import Icone from './Icone.jsx';
import { fmt, normal, parseValor, valorParaCampo } from '../lib/formato.js';
import { lerPlanilha, MODELO_PLANILHA } from '../lib/precos.js';

const novo = () => ({ id: null, nome: '', variante: '', preco: '' });

/** Formulário de um produto: criar (sem id) ou editar (com id). */
function FormProduto({ inicial, salvar, apagar, cancelar }) {
  const [p, setP] = useState(inicial);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const mudar = (campo) => (e) => { setP({ ...p, [campo]: e.target.value }); setErro(''); };

  const enviar = async (e) => {
    e.preventDefault();
    const preco = parseValor(p.preco);
    if (!p.nome.trim()) return setErro('Coloque o nome do produto.');
    if (!(preco > 0)) return setErro('Coloque um preço maior que zero.');
    setEnviando(true);
    try {
      await salvar({ id: p.id, nome: p.nome.trim(), variante: p.variante.trim(), preco });
    } catch (err) {
      setErro(err.status === 0 ? 'Sem internet. Tente de novo.' : err.message);
      setEnviando(false);
    }
  };

  return (
    <form className="form cartao form-produto" onSubmit={enviar}>
      <h2>{p.id ? 'Mudar produto' : 'Novo produto'}</h2>
      <label>Produto
        <input type="text" value={p.nome} onChange={mudar('nome')} placeholder="Ex.: Arroz" maxLength={60} autoFocus={!p.id} />
      </label>
      <div className="duas-colunas">
        <label>Tamanho ou tipo (opcional)
          <input type="text" value={p.variante} onChange={mudar('variante')} placeholder="1 kg, 5 kg, lata…" maxLength={30} />
        </label>
        <label>Preço (R$)
          <input type="text" inputMode="decimal" value={p.preco} onChange={mudar('preco')} placeholder="0,00" autoFocus={!!p.id} />
        </label>
      </div>
      <p className="sub">Mesmo produto com preços diferentes? Cadastre uma linha para cada tamanho (Arroz 1 kg, Arroz 5 kg).</p>
      <p className="erro" aria-live="assertive">{erro}</p>
      <div className="acoes-modal">
        <button type="button" className="btn btn-claro" onClick={cancelar}>Cancelar</button>
        <button type="submit" className="btn" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar'}</button>
      </div>
      {p.id && (
        <button type="button" className="btn-link perigo" onClick={apagar}>Tirar da tabela</button>
      )}
    </form>
  );
}

/** Importar planilha: arquivo CSV ou linhas coladas. O dono revisa (e pode mudar) tudo antes de salvar. */
function Importar({ importar, fechar }) {
  const [texto, setTexto] = useState('');
  const [linhas, setLinhas] = useState(null); // revisão
  const [ignoradas, setIgnoradas] = useState([]);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const arquivo = useRef(null);

  const ler = (t) => {
    const r = lerPlanilha(t);
    if (!r.itens.length) {
      setErro('Não achei produtos com preço. Use uma coluna com o nome e outra com o preço.');
      return;
    }
    setErro('');
    setIgnoradas(r.ignoradas);
    setLinhas(r.itens.map((i, n) => ({ ...i, chave: n, preco: valorParaCampo(i.preco) })));
  };

  const abrirArquivo = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (/\.(xlsx|xls|ods)$/i.test(f.name)) {
      setErro('Esse arquivo é do Excel. No Excel, use “Salvar como” > CSV, ou copie as linhas e cole aqui embaixo.');
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      // planilhas brasileiras antigas saem em Windows-1252: se vier caractere quebrado, lê de novo
      const t = String(leitor.result);
      if (t.includes('�')) {
        const l2 = new FileReader();
        l2.onload = () => ler(String(l2.result));
        l2.readAsText(f, 'windows-1252');
      } else ler(t);
    };
    leitor.readAsText(f, 'utf-8');
  };

  const mudar = (chave, campo, valor) => setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, [campo]: valor } : l)));
  const tirar = (chave) => setLinhas((ls) => ls.filter((l) => l.chave !== chave));

  const salvar = async () => {
    const itens = linhas.map((l) => ({ nome: l.nome.trim(), variante: l.variante.trim(), preco: parseValor(l.preco) }));
    const ruim = itens.findIndex((i) => !i.nome || !(i.preco > 0));
    if (ruim >= 0) return setErro(`Confira a linha ${ruim + 1}: precisa de nome e preço.`);
    setEnviando(true);
    try {
      await importar(itens);
      fechar();
    } catch (err) {
      setErro(err.status === 0 ? 'Sem internet. Tente de novo.' : err.message);
      setEnviando(false);
    }
  };

  const modelo = 'data:text/csv;charset=utf-8,' + encodeURIComponent('﻿' + MODELO_PLANILHA);

  if (linhas) {
    return (
      <div className="cartao importar">
        <h2>Confira antes de salvar</h2>
        <p className="sub">{linhas.length} {linhas.length === 1 ? 'produto' : 'produtos'}. Toque para corrigir. Produto que já está na tabela só troca o preço.</p>
        {ignoradas.length > 0 && <p className="sub">Pulei {ignoradas.length} {ignoradas.length === 1 ? 'linha' : 'linhas'} sem nome ou preço: {ignoradas.slice(0, 3).join(' · ')}{ignoradas.length > 3 ? '…' : ''}</p>}
        <div className="revisao" role="table" aria-label="Produtos da planilha">
          <div className="revisao-linha cabeca-rev" role="row">
            <span role="columnheader">Produto</span><span role="columnheader">Tamanho</span><span role="columnheader">Preço</span><span />
          </div>
          {linhas.map((l, i) => (
            <div className="revisao-linha" role="row" key={l.chave}>
              <input aria-label={`Produto da linha ${i + 1}`} value={l.nome} maxLength={60} onChange={(e) => mudar(l.chave, 'nome', e.target.value)} />
              <input aria-label={`Tamanho da linha ${i + 1}`} value={l.variante} maxLength={30} onChange={(e) => mudar(l.chave, 'variante', e.target.value)} />
              <input aria-label={`Preço da linha ${i + 1}`} value={l.preco} inputMode="decimal" onChange={(e) => mudar(l.chave, 'preco', e.target.value)} />
              <button type="button" className="icone-btn" aria-label={`Tirar ${l.nome}`} onClick={() => tirar(l.chave)}>×</button>
            </div>
          ))}
        </div>
        <p className="erro" aria-live="assertive">{erro}</p>
        <div className="acoes-modal">
          <button type="button" className="btn btn-claro" onClick={() => setLinhas(null)}>Voltar</button>
          <button type="button" className="btn" disabled={enviando || !linhas.length} onClick={salvar}>
            {enviando ? 'Salvando…' : `Salvar ${linhas.length} na tabela`}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cartao importar">
      <h2>Trazer da planilha</h2>
      <p className="sub">Uma linha por produto: nome, tamanho (se tiver) e preço. Serve arquivo CSV ou linhas copiadas do Excel ou do Google Planilhas.</p>
      <input ref={arquivo} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain,.xlsx,.xls" hidden onChange={abrirArquivo} />
      <button type="button" className="btn btn-claro" onClick={() => arquivo.current?.click()}><Icone nome="subir" />Escolher arquivo CSV</button>
      <label className="form">Ou cole as linhas aqui
        <textarea rows={6} value={texto} onChange={(e) => { setTexto(e.target.value); setErro(''); }}
          placeholder={'Arroz\t1 kg\t6,50\nArroz\t5 kg\t28,00\nLeite\t1 L\t5,50'} />
      </label>
      <p className="erro" aria-live="assertive">{erro}</p>
      <div className="acoes-modal">
        <button type="button" className="btn btn-claro" onClick={fechar}>Cancelar</button>
        <button type="button" className="btn" disabled={!texto.trim()} onClick={() => ler(texto)}>Ler as linhas</button>
      </div>
      <a className="btn-link centro" href={modelo} download="tabela-de-precos.csv"><Icone nome="baixar" />Baixar planilha modelo</a>
    </div>
  );
}

/** Tabela de preços: o dono cadastra, muda e apaga; o app usa para somar o fiado. */
export default function TelaPrecos({ cad }) {
  const produtos = cad.dados.produtos;
  const [busca, setBusca] = useState('');
  const [editando, setEditando] = useState(null); // produto (ou novo()) no formulário
  const [importando, setImportando] = useState(false);

  const grupos = useMemo(() => {
    const b = normal(busca);
    const mapa = new Map();
    for (const p of produtos) {
      if (b && !normal(`${p.nome} ${p.variante}`).includes(b)) continue;
      const k = normal(p.nome);
      if (!mapa.has(k)) mapa.set(k, { nome: p.nome, itens: [] });
      mapa.get(k).itens.push(p);
    }
    return [...mapa.values()];
  }, [produtos, busca]);

  const salvar = async (p) => { await cad.salvarProduto(p); setEditando(null); };
  const apagar = (p) => { setEditando(null); cad.apagarProduto(p); };

  if (editando) {
    return (
      <section>
        <FormProduto
          key={editando.id ?? 'novo'}
          inicial={{ ...editando, preco: editando.id ? valorParaCampo(editando.preco) : editando.preco }}
          salvar={salvar} apagar={() => apagar(editando)} cancelar={() => setEditando(null)}
        />
      </section>
    );
  }
  if (importando) return <section><Importar importar={cad.importarProdutos} fechar={() => setImportando(false)} /></section>;

  return (
    <section className="tela-precos">
      <p className="sub">Com a tabela pronta, é só falar “Maria, 2 arroz de 5 quilos e 1 leite” que o app soma a conta.</p>
      <div className="acoes-precos">
        <button className="btn" onClick={() => setEditando(novo())}><Icone nome="mais" />Novo produto</button>
        <button className="btn btn-claro" onClick={() => setImportando(true)}><Icone nome="subir" />Trazer da planilha</button>
      </div>

      {produtos.length > 0 && (
        <input type="search" placeholder={`Procurar entre ${produtos.length} produtos`} value={busca}
          onChange={(e) => setBusca(e.target.value)} aria-label="Procurar produto" />
      )}

      {produtos.length === 0 ? (
        <div className="vazio">
          <p><b>A tabela ainda está vazia.</b></p>
          <p>Cadastre os produtos que mais saem, ou traga tudo de uma planilha de uma vez.</p>
        </div>
      ) : grupos.length === 0 ? (
        <p className="vazio">Nenhum produto com “{busca}”.</p>
      ) : (
        <ul className="lista lista-precos">
          {grupos.map((g, i) => (
            <li key={g.nome} className="grupo-preco" style={{ '--i': i }}>
              <strong>{g.nome}</strong>
              {g.itens.map((p) => (
                <button key={p.id} type="button" className="linha-preco" onClick={() => setEditando(p)}
                  aria-label={`Mudar ${p.nome} ${p.variante}, ${fmt(p.preco)}`}>
                  <span>{p.variante || 'Preço único'}</span>
                  <b>{fmt(p.preco)}</b>
                </button>
              ))}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
