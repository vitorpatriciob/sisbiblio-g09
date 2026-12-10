# SisBiblio

Sistema de biblioteca com gestão de acervo, clientes, empréstimos, devoluções e reservas.

Projeto do **Grupo 09** para a disciplina de **Teste e Qualidade de Software — CEUB**, com orientação do **Prof. Leonardo Pol**.

**Integrantes:** Gabriel Pereira Melo dos Santos, Vitor de Assis Patricio Borges e Ryan Ribeiro dos Santos.

[Abrir online](https://vitorpatriciob.github.io/sisbiblio-g09/) · [Baixar ZIP leve para a sala](https://github.com/vitorpatriciob/sisbiblio-g09/raw/refs/heads/main/downloads/SisBiblio-Sala.zip)

## Rodar no computador da sala

**Requisito:** [Node.js com npm](https://nodejs.org/en/download), versão 18 ou superior.

Extraia o ZIP, abra o terminal na pasta que contém `package.json` e execute:

```powershell
npm.cmd start
```

O navegador abre automaticamente em **http://127.0.0.1:5173/**. Não precisa instalar dependências, compilar ou ter internet.

- Mantenha o terminal aberto. Para encerrar, pressione **Ctrl+C**.
- Os dados ficam salvos no navegador. Use sempre o mesmo navegador e endereço para reencontrá-los.
- No Windows, também pode abrir `INICIAR_SISBIBLIO.bat`. No macOS/Linux, use `npm start`.

## Rodar com banco SQLite

Use o [repositório completo](https://github.com/vitorpatriciob/sisbiblio-g09/archive/refs/heads/main.zip) e **Node.js 22.13 ou superior**. A primeira execução instala as dependências e precisa de internet:

```powershell
npm.cmd run local:db
```

Abra **http://127.0.0.1:5173/** e clique em **Entrar na biblioteca**. Encerre a apresentação antes de usar este modo. O banco fica em `.wrangler/state`, separado dos dados do navegador.

## Desenvolvimento

No repositório completo, com **Node.js 22.13 ou superior**:

```powershell
npm.cmd run install:ci
npm.cmd run dev:demo
```

O ambiente de desenvolvimento abre em **http://127.0.0.1:5174/**.

- **Atualizar a apresentação após editar o código:** `npm.cmd run build:demo`.
- **Testar regras e banco:** `npm.cmd test`.
- **Testar o servidor da apresentação:** `npm.cmd run test:apresentacao`.

O ZIP leve contém apenas a apresentação pronta. Os comandos de SQLite e desenvolvimento exigem o repositório completo.

**Tecnologias:** React, TypeScript, Vite/Vinext, SQLite/D1, Drizzle e IndexedDB.
