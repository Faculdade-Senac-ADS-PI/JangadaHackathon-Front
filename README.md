# Caderneta — Frontend

**Caderneta**: o caderno de fiado no celular. Anote, receba e cobre pelo WhatsApp, com poucos botões e frases curtas,
pensado para quem tem pouca escolaridade.
Desafio Jangada Senac 2026.2 · Rota Tecnologia · T1 Digitalização do pequeno negócio.

Backend (API em Java): repositório `JangadaHackathon-Back`, na pasta `backend/` deste projeto.

## O problema

> O dono da mercearia anota o fiado no caderno. Na hora de cobrar, não sabe quem deve, quanto, nem desde quando, e fica sem graça de cobrar.

## Funcionalidades

- **Entrar** com o código da loja (6 caracteres) e um PIN de 4 a 6 números, ou **criar** uma caderneta nova
- **Anotar fiado** em 2 toques, ou falando: "Maria, 15 reais, pão e leite"
- **Recebi**: pagamento parcial ou "Pagou tudo" (o servidor abate dos fiados mais antigos primeiro)
- **Vendi à vista**: só o valor, sem cliente, para fechar o caixa do dia
- **Cobrar no WhatsApp**: mensagem educada pronta, com saldo e chave Pix
- **Assistente**: "Quem cobrar hoje", com o motivo de cada sugestão em uma frase simples (regras do backend, sem IA)
- **Visão de CRM**: funil de cobrança, números do dia, vendas dos últimos 14 dias e atividade recente
- **Agenda**: mês a mês e dia a dia, com % do fiado recuperado e dias médios para receber
- **Desfazer** depois de toda ação
- Tema **claro e escuro**; layout de **celular** e de **computador** diferentes
- App **sempre online**: o servidor é a fonte única dos dados (sem internet, o app avisa e tenta de novo)

## Tecnologias

React 19 + Vite 7, JavaScript puro, PWA (manifest e service worker só para os arquivos do app), Web Speech API.
Visual: estilo editorial e leve (serifa nos títulos, bordas quase invisíveis, paleta de marca fixa nos dois temas).

## Rodando

Com o backend rodando em `localhost:8000` (veja o README do backend):

```powershell
pnpm install
```

```powershell
pnpm dev
```

Abra http://localhost:5173. Em desenvolvimento, o Vite repassa `/api` para o backend.
A loja de demonstração do backend (`--popular-demo`) tem código `DEMA22` e PIN `1234`; também dá para criar uma
caderneta nova e usar o botão "Ver com dados de exemplo".

```powershell
pnpm test
```

## Build e deploy

```powershell
pnpm build
```

Gera a pasta `dist/` (site estático, ex.: Vercel ou Netlify). Defina o endereço do backend antes do build e
inclua o domínio do site em `CORS_ALLOWED_ORIGINS` no backend:

```powershell
$env:VITE_API_URL = "https://seu-backend.exemplo.com/api/v1"; pnpm build
```

## Estrutura

```
src/
  App.jsx                 login, carregamento e navegação (celular x computador)
  components/             Entrar, Início (celular e computador), Cliente, Agenda, Ajustes, modal, assistente, CRM
  hooks/useCaderneta.js   estado: chama a API, recarrega os dados e oferece o "Desfazer"
  hooks/useTema.js        tema claro/escuro
  lib/api.js              cliente HTTP (JWT com renovação automática)
  lib/adaptar.js          respostas da API -> formato das telas
  lib/crm.js              funil, KPIs, atividade e vendas por dia
  styles/                 tokens (paleta fixa) e camadas de estilo
public/                   manifest, ícones e service worker
```
