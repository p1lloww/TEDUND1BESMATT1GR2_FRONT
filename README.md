# TEDUND1BESMATT1GR2_FRONT

Front-end do **SCEA — Sistema de Controle de Espaços Acadêmicos** (TED de Arquitetura de Software, UCSal, grupo 2). O back-end fica no repositório `TEDUND1BESMATT1GR2_BACK`.

| | |
|---|---|
| Linguagem | TypeScript |
| Framework | Angular 21 (componentes standalone, signals, sem zone.js) |
| Build | Angular CLI (`@angular/build`) |
| Testes | Vitest, via `ng test` |
| Comunicação | REST/JSON com o back-end (RNF021) |

## Documentação

As regras gerais do projeto ficam em `docs/` do repositório do back-end. Leia antes de codar:

- **Documento de Requisitos**: RF, RNF e RN. Os IDs são citados nas issues e nos commits.
- **Decisões**: decisões D01 em diante sobre ambiguidades do cenário, arquitetura e processo.
- **Guia do Sistema**: módulos, camadas e glossário PT → EN.
- **Padrão de API**: formato de erro (`ApiError`), sanitização e convenções dos endpoints.

## Como rodar

Pré-requisito: Node.js 22 LTS (mínimo 20.19) e npm.

```bash
npm install      # instala as dependências
npm start        # sobe em http://localhost:4200 (ambiente de desenvolvimento)
npm test         # testes unitários (modo observação); use -- --watch=false para uma execução
npm run build    # build de produção em dist/scea-front
```

O front em desenvolvimento chama o back em `http://localhost:8080`. Suba o back-end antes (veja o README do `TEDUND1BESMATT1GR2_BACK`).

### Ambientes e URL da API

| Arquivo | Uso | `apiUrl` |
|---|---|---|
| `src/environments/environment.development.ts` | `npm start` e `ng build --configuration development` | `http://localhost:8080` |
| `src/environments/environment.ts` | build de produção (`npm run build`) | `/api` |

Para apontar para outra API, altere o `apiUrl` do arquivo correspondente. O CORS do back-end aceita apenas a origem do front (RNF011).

## Mapa do código

O front espelha os módulos do back-end (D16): uma feature por módulo, carregada sob demanda (lazy loading).

```
src/app/
├── app.ts / app.config.ts / app.routes.ts
├── core/              Infraestrutura usada pela aplicação inteira
│   ├── http/          ApiService (REST/JSON), ApiError, URL da API
│   ├── auth/          AuthService, interceptor do token, guards, perfis
│   ├── layout/        Shell (cabeçalho, menu responsivo) e título da página
│   └── navigation/    Itens de menu e perfis permitidos por módulo
├── shared/            Componentes e utilitários reutilizáveis (sem regra de negócio)
│   ├── ui/            form-field, alert, confirm-dialog, page-placeholder
│   ├── forms/         applyApiErrors (erros do back junto ao campo)
│   ├── formatting/    locale pt-BR, telefone, datas
│   ├── pipes/         dataBr, horaBr, dataHoraBr, telefoneBr
│   └── directives/    appPhoneMask
├── home/              Página inicial com atalhos conforme o perfil
└── features/          Um diretório por módulo do back-end
    ├── estrutura/     Estrutura Acadêmica (academic)
    ├── identidade/    Identidade e Acesso (identity): login e troca de senha
    ├── espacos/       Espaços (spaces)
    ├── solicitacoes/  Solicitações (requests)
    └── auditoria/     Auditoria (audit)
```

Cada feature expõe um `<módulo>.routes.ts` carregado por `loadChildren`. Telas novas entram em `features/<módulo>/pages/<tela>/`.

### Rotas e perfis

| Rota | Módulo | Perfis com acesso |
|---|---|---|
| `/identidade/login` | Identidade e Acesso | público |
| `/identidade/trocar-senha` | Identidade e Acesso | autenticado (senha temporária) |
| `/inicio` | Página inicial | qualquer perfil autenticado |
| `/estrutura` | Estrutura Acadêmica | Administrador |
| `/espacos` | Espaços | Colaborador, Usuário |
| `/solicitacoes` | Solicitações | Usuário, Colaborador |
| `/auditoria` | Auditoria | Administrador |

Os perfis do back são `ADMIN`, `COLLABORATOR` e `USER` e se acumulam (RF002). Os guards e o menu só escondem o que o perfil não permite; **a autorização real é do back-end** (RNF010).

### Autenticação

- `POST /auth/login` recebe `{ login, password }` e devolve `{ token, roles, mustChangePassword }`. `POST /auth/logout` encerra a sessão no back.
- O token fica no `sessionStorage` e o interceptor o envia como `Authorization: Bearer` apenas nas requisições para a URL da API.
- Resposta `401` (fora do login e do logout) ou token expirado leva ao login com o aviso de sessão expirada (RF003, RNF014).
- Se `mustChangePassword` for verdadeiro, o usuário só acessa `/identidade/trocar-senha` (RF048, D15).

## Padrões de código

- **Regras de negócio e validações só no back-end** (RNF022). O front apresenta, coleta e exibe os erros devolvidos pela API.
- **Erros do back junto ao campo** (RNF003): use `app-form-field` com `applyApiErrors(form, toApiError(error))`. A mensagem geral devolvida por `applyApiErrors` vai num `app-alert`.
- **Ações de impacto pedem confirmação** (RNF004): `ConfirmDialogService.confirm({ ... })` devolve uma `Promise<boolean>`.
- **Formato brasileiro** (RNF005): exiba datas, horas e telefones com `dataBr`, `horaBr`, `dataHoraBr` e `telefoneBr`. Campos de telefone usam `appPhoneMask`, que guarda só os dígitos, como a API espera.
- **Requisições** sempre pelo `ApiService`, nunca com URL escrita à mão. Não há `DELETE`: a inativação é um endpoint próprio (D07).
- **Segurança**: não usar `innerHTML` nem `bypassSecurityTrust*` com dados vindos da API (o Angular escapa as interpolações).
- **Textos da interface em português (pt-BR)**; código, pastas de código e nomes de classes seguem o glossário do Guia do Sistema, exceto os diretórios das features, que usam os nomes em português do backlog.
- **Componentes** standalone com `ChangeDetectionStrategy.OnPush`, `input()`/`signal()` e injeção por `inject()`.
- Todo código novo acompanha testes (`*.spec.ts`) ao lado do arquivo.

## Fluxo de trabalho

- Tarefas no GitHub Project **SCEA - TED GR2**. Título das issues: `[CÓD] título`.
- Crie uma branch (`feat/CÓD-descricao`, `fix/...`, `docs/...`), abra um PR com `Closes #N` e peça aprovação.
- Mensagens de commit no formato `feat(CÓD): descrição` (ex.: `feat(GES-07): cria scaffold Angular`).
- Rode `npm test -- --watch=false` e `npm run build` antes de abrir o PR.
