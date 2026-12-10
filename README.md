# SisBiblio

Sistema de biblioteca do **Grupo 09**, desenvolvido a partir do estudo de caso da disciplina de **Teste e Qualidade de Software**, do **Centro Universitário de Brasília - CEUB**, com orientação do **Prof. Leonardo Pol**.

**[Abrir a demonstração](https://vitorpatriciob.github.io/sisbiblio-g09/)**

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

## Executar localmente

Requisito: **Node.js 22.13 ou mais recente**.

No Windows, extraia o projeto e abra **INICIAR_SISBIBLIO.bat**. Aguarde a preparação, acesse **http://127.0.0.1:5173/** e clique em **Entrar na biblioteca**. Mantenha a janela do servidor aberta enquanto usa o sistema. A primeira execução precisa de internet para instalar as dependências.

Em macOS ou Linux, utilize:

```bash
npm run install:ci
npm run local
```

O ambiente local usa a identidade de demonstração fornecida pelo starter. Na versão de servidor publicada no Sites, a autenticação é feita pela plataforma. O banco local e o banco publicado são independentes.

Para testar somente a demonstração estática:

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
