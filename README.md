# SisBiblio

Sistema de biblioteca do **Grupo 09**, desenvolvido a partir do estudo de caso da disciplina de **Teste e Qualidade de Software**, do **Centro Universitário de Brasília - CEUB**, com orientação do **Prof. Leonardo Pol**.

**[Abrir a demonstração](https://vitorpatriciob.github.io/sisbiblio-g09/)**

**[Como baixar e rodar no Windows](#como-baixar-e-rodar-no-windows)**

Para apresentar na sala sem instalar programas, basta abrir a demonstração acima em um navegador com internet. Para baixar o projeto e executá-lo no computador Windows, siga o passo a passo abaixo.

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

- **Node.js 22.13 ou superior, com npm.** Baixe no [site oficial do Node.js](https://nodejs.org/en/download), selecione Windows e use o instalador `.msi` de uma versão LTS. O npm vem junto. Mantenha as opções padrão do instalador, incluindo a adição ao PATH.
- **Um navegador**, como Microsoft Edge, Google Chrome ou Firefox.
- **Internet na primeira execução**, para baixar as dependências do projeto.
- **Permissão para instalar o Node.js**, caso ele ainda não esteja no computador da sala. Se a instalação for restrita, solicite ao responsável ou utilize a demonstração online.

Baixando pelo ZIP, você não precisa instalar Git, VS Code, Python nem um banco de dados separado. O próprio projeto prepara o banco SQLite local.

### 1. Baixar o projeto do GitHub

1. Abra [este repositório](https://github.com/vitorpatriciob/sisbiblio-g09).
2. Clique no botão verde **Code** e depois em **Download ZIP**.
3. Clique com o botão direito no ZIP baixado e escolha **Extrair Tudo...**.
4. Abra a pasta extraída `sisbiblio-g09-main`. Entre na pasta que contém os arquivos `package.json` e `INICIAR_SISBIBLIO.bat`.

Execute o projeto depois de extrair todos os arquivos. Abrir um arquivo de dentro do ZIP não prepara o sistema corretamente.

### 2. Iniciar o sistema

1. Dê dois cliques em **INICIAR_SISBIBLIO.bat**.
2. Aguarde a janela instalar os componentes, compilar o projeto e preparar o banco. A primeira abertura pode levar alguns minutos.
3. Quando o servidor estiver pronto, abra manualmente **http://127.0.0.1:5173/** no navegador. O script não abre o navegador automaticamente.
4. Clique em **Entrar na biblioteca**. O ambiente local usa um perfil de demonstração, sem necessidade de criar conta ou informar uma senha.

**Mantenha a janela do terminal aberta durante a apresentação.** Para encerrar o servidor, pressione **Ctrl+C** nessa janela e confirme se solicitado. Para abrir novamente, execute o mesmo arquivo `.bat`. Os dados locais ficam na pasta `.wrangler/state`; mantenha a pasta do projeto para preservá-los.

### Alternativa pelo terminal

Se preferir usar comandos, abra a pasta extraída no Explorador de Arquivos, digite `cmd` na barra de endereço e pressione **Enter**. No Prompt de Comando que abrir nessa pasta, execute:

```bat
node --version
npm.cmd --version
npm.cmd run install:ci
npm.cmd run local
```

Os dois primeiros comandos conferem a instalação. A versão do Node precisa ser **22.13 ou superior**. Depois, acesse **http://127.0.0.1:5173/**. Os comandos com `npm.cmd` também funcionam no PowerShell, sem alterar a política de execução do Windows.

### Se não abrir no computador da sala

- **“node não é reconhecido” ou “npm não é reconhecido”:** instale o Node.js com npm e PATH habilitados. Feche e reabra o terminal antes de tentar novamente.
- **Erro ao instalar dependências:** confira a conexão e se a rede permite baixar pacotes do npm. Se a rede ou a instalação estiverem bloqueadas, utilize a demonstração online.
- **Página local não carrega:** confira se a preparação terminou e se a janela do servidor continua aberta. Use o endereço `http://127.0.0.1:5173/`.
- **Porta 5173 em uso:** encerre a execução anterior do SisBiblio antes de abrir outra.

**Para a apresentação:** teste a instalação no computador da sala antes de começar, se possível. Deixe também este link disponível: **https://vitorpatriciob.github.io/sisbiblio-g09/**. A demonstração online precisa apenas de navegador e internet; seus dados ficam salvos no navegador de cada visitante e são independentes do banco local.

## Executar em macOS ou Linux

Com Node.js 22.13 ou superior e npm instalados, utilize na pasta do projeto:

```bash
npm run install:ci
npm run local
```

O ambiente local usa uma identidade de demonstração e um banco SQLite próprio.

Para testar somente a demonstração estática, depois de instalar as dependências:

```bash
npm run dev:demo
```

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
npx tsc --noEmit --incremental false
npm run build
npm run build:demo
```

O projeto possui **35 testes automatizados**, incluindo validação de CPF, disponibilidade, duplicidades, reservas, histórico, persistência e concorrência de empréstimos no SQLite.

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
