# SisBiblio

Sistema de biblioteca do **Grupo 09**, desenvolvido a partir do estudo de caso da disciplina de **Teste e Qualidade de Software**, do **Centro Universitário de Brasília - CEUB**, com orientação do **Prof. Leonardo Pol**.

**[Abrir a demonstração](https://vitorpatriciob.github.io/sisbiblio-g09/)**

**[Como baixar e rodar no Windows](#como-baixar-e-rodar-no-windows)**

**[Baixar o pacote leve para a sala (ZIP)](https://github.com/vitorpatriciob/sisbiblio-g09/raw/refs/heads/main/downloads/SisBiblio-Sala.zip)** — extraia os arquivos, abra um terminal na pasta e execute `npm.cmd start`. Esse pacote contém somente a apresentação pronta, sem dependências para instalar.

Para apresentar na sala, baixe e extraia o projeto, abra um terminal na pasta e execute **`npm.cmd start`**. O navegador abre automaticamente, sem instalar dependências, compilar ou precisar de internet. Basta ter Node.js com npm instalado. A demonstração online acima continua disponível como alternativa.

## Sobre o projeto

O SisBiblio organiza o acervo, os clientes, os empréstimos, as devoluções e as reservas de uma biblioteca. O projeto relaciona requisitos e casos de uso às verificações previstas nos artefatos de teste.

**Integrantes:** Gabriel Pereira Melo dos Santos, Vitor de Assis Patricio Borges e Ryan Ribeiro dos Santos.

## Funcionalidades

- Painel com indicadores e atividade recente.
- Cadastro, edição e busca de clientes, com validação de CPF.
- Gestão de livros, revistas e exemplares com códigos próprios.
- Aquisição de cópias e retirada de exemplares danificados ou obsoletos.
- Empréstimos somente para clientes ativos e exemplares disponíveis.
- Devoluções que encerram o empréstimo e liberam a cópia.
- Reservas de obras sem exemplares disponíveis.
- Cancelamento explícito ou automático da reserva ao emprestar a obra ao cliente que reservou.
- Bloqueio de CPF, empréstimo e reserva duplicados.
- Preservação do histórico e bloqueio de exclusão com operações abertas.

## Demonstração no GitHub Pages

A pasta `docs/` contém a interface compilada. A demonstração salva os dados em **IndexedDB no navegador de cada visitante**, sem banco compartilhado e sem login real. As pessoas e os contatos iniciais são exemplos fictícios.

A versão completa com API e banco **SQLite/D1** também faz parte do projeto. A primeira versão não contempla notificações, multas, prazos nem verificação de atrasos.

## Como baixar e rodar no Windows

### O que precisa estar instalado

- **Node.js 18 ou superior, com npm.** O modo apresentação funciona inclusive com Node 22.11. Para instalar, baixe uma versão LTS no [site oficial do Node.js](https://nodejs.org/en/download), selecione Windows e use o instalador `.msi`. Mantenha as opções padrão, incluindo a adição ao PATH.
- **Um navegador**, como Microsoft Edge, Google Chrome ou Firefox.
- **Permissão para instalar o Node.js**, caso ele ainda não esteja no computador da sala. Se a instalação for restrita, solicite ao responsável ou utilize a demonstração online.

O modo apresentação já vem compilado na pasta `docs/`. Você não precisa executar `npm install`, instalar Git, VS Code, Python, Codex ou um banco separado. Depois de baixar o projeto e instalar o Node.js, ele funciona sem internet.

### 1. Baixar o projeto do GitHub

1. Abra [este repositório](https://github.com/vitorpatriciob/sisbiblio-g09).
2. Clique no botão verde **Code** e depois em **Download ZIP**.
3. Clique com o botão direito no ZIP baixado e escolha **Extrair Tudo...**.
4. Abra a pasta extraída `sisbiblio-g09-main`. Entre na pasta que contém os arquivos `package.json` e `INICIAR_SISBIBLIO.bat`.

Execute o projeto depois de extrair todos os arquivos. Abrir um arquivo de dentro do ZIP não prepara o sistema corretamente.

### 2. Iniciar o sistema

Abra um terminal na pasta que contém `package.json` e execute:

```bat
npm.cmd start
```

O sistema abre automaticamente no navegador em **http://127.0.0.1:5173/**. Se o navegador não abrir, acesse esse endereço manualmente. O comando anterior **`npm.cmd run local`** também abre o modo apresentação. No Prompt de Comando, pode usar **`npm start`**; `npm.cmd` também funciona no PowerShell, sem alterar a política de execução do Windows.

Como alternativa, dê dois cliques em **INICIAR_SISBIBLIO.bat**.

**Mantenha o terminal aberto durante a apresentação.** Para encerrar, pressione **Ctrl+C** e confirme se solicitado. Ao executar o comando novamente com a apresentação ainda aberta, ele reaproveita o servidor existente.

Os cadastros e as movimentações ficam no **IndexedDB do navegador**, sem login real nem banco compartilhado. Use sempre o mesmo navegador e **http://127.0.0.1:5173/** para reencontrar seus dados. A demonstração online e o SQLite possuem dados independentes. Não use janela anônima nem limpe os dados do navegador se quiser preservá-los.

Para iniciar sem abrir outra aba, use `npm.cmd start -- --no-open`.

### Se não abrir no computador da sala

- **“node não é reconhecido” ou “npm não é reconhecido”:** instale o Node.js com npm e PATH habilitados. Feche e reabra o terminal antes de tentar novamente.
- **Página local não carrega:** confira se a janela do servidor continua aberta. Use o endereço `http://127.0.0.1:5173/`.
- **“Apresentação compilada não foi encontrada”:** extraia o projeto inteiro, incluindo a pasta `docs/`, antes de iniciar.
- **Porta 5173 ocupada por outro programa:** encerre esse programa antes de iniciar. Se for outra execução da apresentação, o comando a reutiliza automaticamente.

**Para a apresentação:** teste a instalação no computador da sala antes de começar, se possível. Deixe também este link disponível: **https://vitorpatriciob.github.io/sisbiblio-g09/**. A demonstração online precisa apenas de navegador e internet; seus dados ficam salvos no navegador de cada visitante e são independentes do banco local.

## Executar em macOS ou Linux

Com Node.js 18 ou superior e npm instalados, utilize na pasta do projeto:

```bash
npm start
```

O mesmo modo apresentação funciona sem instalar dependências e abre o navegador automaticamente.

## Versão completa com SQLite e desenvolvimento

Essa versão continua disponível e preserva o banco anterior em `.wrangler/state`. Ela requer **Node.js 22.13 ou superior**, internet e instalação de dependências na primeira execução:

```bat
npm.cmd run local:db
```

O inicializador seleciona um Node compatível já instalado, prepara a aplicação e aplica as migrações locais. Nesse modo, abra **http://127.0.0.1:5173/** e clique em **Entrar na biblioteca**. Encerre o modo apresentação antes de iniciar a versão com SQLite, pois os dois usam a mesma porta.

Para alterar a interface da apresentação, depois de instalar as dependências com `npm run install:ci`:

```bash
npm run dev:demo
```

Depois de alterar fontes em `app/` ou `demo/`, execute **`npm run build:demo`** com Node.js 22.13 ou superior para atualizar `docs/`. O comando de apresentação abre a versão já compilada; ele não recompila alterações feitas no código.

## Roteiro de demonstração

1. Abra **Acervo** e busque **Dom Casmurro**.
2. Confira os códigos e a disponibilidade de cada exemplar.
3. Registre a devolução de uma cópia.
4. Empreste essa cópia para **Marina Costa**, que possui uma reserva inicial da obra.
5. Confira o empréstimo e o encerramento automático da reserva.
6. Tente cadastrar um CPF já existente para demonstrar a validação.
7. Recarregue a página e confirme a persistência dos dados.

## Testes e compilação

```bash
npm test
npm run test:apresentacao
npx tsc --noEmit --incremental false
npm run build
npm run build:demo
```

Os testes cobrem validação de CPF, disponibilidade, duplicidades, reservas, histórico, persistência, concorrência de empréstimos no SQLite e o servidor offline com compressão, cache e proteção de arquivos.

## Estrutura

- `app/`: interface React e API.
- `lib/`: validação, regras de negócio e dados de exemplo.
- `db/` e `drizzle/`: esquema e migrações.
- `demo/`: demonstração com IndexedDB.
- `docs/`: arquivos compilados para o GitHub Pages.
- `tests/`: testes de validação e integração.
- `scripts/`: preparação e execução local.

## Tecnologias

React, TypeScript, Vite/Vinext, Cloudflare D1/SQLite, Drizzle e IndexedDB.

Para publicar a demonstração, utilize **Settings > Pages > Deploy from a branch > main > /docs**. Depois de alterar a interface, execute `npm run build:demo` e envie a pasta `docs/` atualizada.
