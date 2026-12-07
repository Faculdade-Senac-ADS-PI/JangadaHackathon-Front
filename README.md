# Caderneta — Frontend

**Caderneta**: o caderno de fiado no celular. Anote, receba e cobre pelo WhatsApp, sem cadastro e sem treinamento.
Desafio Jangada Senac 2026.2 · Rota Tecnologia · T1 Digitalização do pequeno negócio.

Backend: [backend-desafio-jangada-hackathon](https://github.com/Faculdade-Senac-ADS-PI/backend-desafio-jangada-hackathon)

## O problema

> O dono da mercearia anota o fiado no caderno. Na hora de cobrar, não sabe quem deve, quanto, nem desde quando, e fica sem graça de cobrar.

## Funcionalidades

- **Anotar fiado** em 2 toques, ou falando: "Maria, 15 reais, pão e leite"
- **Recebi**: pagamento parcial ou "Pagou tudo". Se a pessoa não deve nada, o app oferece anotar o fiado com o nome já preenchido
- **Vendi à vista**: só o valor, sem cliente, para fechar o caixa do dia
- **Cobrar no WhatsApp**: mensagem educada pronta, com saldo e chave Pix
- **A receber** no topo e alerta para quem passou de 30 dias
- **Linha "Hoje"**: quanto vendeu e quanto entrou no caixa no dia
- **Agenda**: mês a mês e dia a dia (vendeu, à vista, fiado, recebido, entrou no caixa, a receber), com % do fiado recuperado e dias médios para receber
- **Desfazer** depois de toda ação
- Funciona **sem internet** (PWA) e sincroniza com o backend quando a conexão volta
- Mesmo **código da loja** abre os dados em outro celular

## Tecnologias

React 19 + Vite 7, JavaScript puro, PWA (service worker + manifest), Web Speech API.

## Rodando

Com o [backend](https://github.com/Faculdade-Senac-ADS-PI/backend-desafio-jangada-hackathon) rodando em `localhost:3001`:

```powershell
npm install
```

```powershell
npm run dev
```

Abra http://localhost:5173. Em desenvolvimento, o Vite repassa `/api` para o backend.

```powershell
npm test
```

## Build e deploy

```powershell
npm run build
```

Gera a pasta `dist/` (site estático). Se o backend estiver em outro domínio, defina antes do build:

```powershell
$env:VITE_API_URL = "https://seu-backend.exemplo.com/api"; npm run build
```

## Estrutura

```
src/
  App.jsx               telas e navegação
  components/           Início, Cliente, Agenda, Ajustes, modal de lançamento, toast
  hooks/useCaderneta.js estado offline-first + sincronização com a API
  hooks/useRota.js      roteamento por hash
  lib/                  regras puras (cálculos, voz, WhatsApp, API) + testes
public/                 manifest, ícone e service worker
```
