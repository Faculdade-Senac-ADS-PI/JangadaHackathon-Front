import { useState } from 'react';
import Icone from './Icone.jsx';
import BotaoTema from './BotaoTema.jsx';

const PIN_OK = /^\d{4,6}$/;
const CODIGO_OK = /^[A-HJKMNP-Z2-9]{6}$/;

function mensagemDeErro(e, aoEntrar) {
  if (e.status === 0) return 'Sem internet. Confira a conexão e tente de novo.';
  if (e.status === 401 || e.status === 404) return 'Código ou PIN incorretos. Confira e tente de novo.';
  if (e.status === 429) return 'Muitas tentativas. Espere um pouco e tente de novo.';
  if (e.status === 400 && !aoEntrar) return e.message || 'Confira os dados.';
  return e.message || 'Não foi possível. Tente de novo.';
}

/** Entrada do app: entrar com código + PIN, criar uma caderneta nova ou ver a de exemplo. */
export default function TelaEntrar({ cad, tema }) {
  const [aba, setAba] = useState('entrar'); // entrar | criar
  const [codigo, setCodigo] = useState('');
  const [nome, setNome] = useState('');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [criada, setCriada] = useState(null); // resposta da criação, enquanto a pessoa anota o código

  const trocar = (nova) => { setAba(nova); setErro(''); };

  const entrar = async (cod, senha) => {
    setErro('');
    if (!CODIGO_OK.test(cod)) return setErro('O código tem 6 letras ou números.');
    if (!PIN_OK.test(senha)) return setErro('O PIN tem de 4 a 6 números.');
    setEnviando(true);
    try { await cad.entrar({ codigo: cod, pin: senha }); } catch (e) { setErro(mensagemDeErro(e, true)); } finally { setEnviando(false); }
  };

  const criar = async (e) => {
    e.preventDefault();
    setErro('');
    if (!PIN_OK.test(pin)) return setErro('O PIN tem de 4 a 6 números.');
    if (pin !== pin2) return setErro('Os dois PINs são diferentes.');
    setEnviando(true);
    try { setCriada(await cad.criarLoja({ pin, nome: nome.trim() })); } catch (err) { setErro(mensagemDeErro(err, false)); } finally { setEnviando(false); }
  };

  return (
    <main className="entrar">
      <div className="entrar-tema"><BotaoTema tema={tema.tema} alternar={tema.alternar} /></div>

      <header className="entrar-topo">
        <img src="/icon-192.png" alt="" width="64" height="64" />
        <h1>Caderneta</h1>
        <p>O caderno de fiado no celular</p>
      </header>

      {criada ? (
        <section className="entrar-cartao pronta" aria-live="polite">
          <h2>Sua caderneta está pronta</h2>
          <p>Anote o seu código. Você vai usar ele e o seu PIN para entrar em outro celular.</p>
          <strong className="codigo grande">{criada.codigo}</strong>
          <button className="btn" onClick={() => cad.aceitarLoja(criada)}><Icone nome="ok" />Começar</button>
        </section>
      ) : (
        <section className="entrar-cartao">
          <div className="abas" role="tablist" aria-label="Entrar ou criar">
            <button role="tab" aria-selected={aba === 'entrar'} className={aba === 'entrar' ? 'ativa' : ''} onClick={() => trocar('entrar')}>Já tenho</button>
            <button role="tab" aria-selected={aba === 'criar'} className={aba === 'criar' ? 'ativa' : ''} onClick={() => trocar('criar')}>Criar nova</button>
          </div>

          {aba === 'entrar' ? (
            <form className="form" onSubmit={(e) => { e.preventDefault(); entrar(codigo.trim().toUpperCase(), pin); }}>
              <label>Código da loja
                <input type="text" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} placeholder="Ex.: K7M2QX" maxLength={6} autoCapitalize="characters" autoComplete="username" />
              </label>
              <label>PIN (4 a 6 números)
                <input type="password" inputMode="numeric" pattern="[0-9]*" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} maxLength={6} autoComplete="current-password" />
              </label>
              <p className="erro" aria-live="assertive">{erro}</p>
              <button className="btn" type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
              <button type="button" className="btn-link" onClick={() => entrar('DEMA22', '1234')} disabled={enviando}>Ver a loja de exemplo</button>
            </form>
          ) : (
            <form className="form" onSubmit={criar}>
              <label>Nome do seu comércio (se quiser)
                <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Mercearia do Seu João" maxLength={60} />
              </label>
              <label>Crie um PIN (4 a 6 números)
                <input type="password" inputMode="numeric" pattern="[0-9]*" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} maxLength={6} autoComplete="new-password" />
              </label>
              <label>Repita o PIN
                <input type="password" inputMode="numeric" pattern="[0-9]*" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} maxLength={6} autoComplete="new-password" />
              </label>
              <p className="erro" aria-live="assertive">{erro}</p>
              <button className="btn" type="submit" disabled={enviando}>{enviando ? 'Criando…' : 'Criar minha caderneta'}</button>
            </form>
          )}
        </section>
      )}
    </main>
  );
}
