# Grifus

Aplicativo desktop de comunicação inspirado no Discord, com servidores, canais de texto e voz,
chat em tempo real e compartilhamento de tela em alta qualidade.

> Projeto em desenvolvimento. Nome provisório.

![Imagem ilustrativa, não é a versão final do app](image.png)

## Tecnologias

Electron, React, Vite (electron-vite), JavaScript.

## Backend (desenvolvimento)

Requer PostgreSQL instalado e um banco `grifus` (veja `docs/decisions/0002-backend-e-autenticacao.md`).

```bash
Copy-Item server/.env.example server/.env   # depois ajuste REGISTRATION_CODE
npm install
npm run db:migrate
npm run server:dev
```

## Como rodar

```bash
npm install
npm run dev
```

## Status

- [x] Interface, servidores e canais
- [x] Envio de mensagens (estado local)
- [ ] Backend, contas e mensagens em tempo real
- [ ] Voz e compartilhamento de tela
