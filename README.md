# SCEA Frontend

Frontend do Sistema de Controle de Espaços Acadêmicos (SCEA), desenvolvido em Angular.

## Como executar

Há dois caminhos. Nos dois, o back-end vem do repositório [TEDUND1BESMATT1GR2_BACK](https://github.com/p1lloww/TEDUND1BESMATT1GR2_BACK).

### Sistema completo (modo entrega)

É o caminho para quem só quer usar o sistema, e o modo da demonstração: front, back, banco e Mailpit em containers, atrás do proxy Nginx em HTTPS (D23). Precisa só do **Docker**: o Node não precisa estar instalado, porque este front é compilado dentro da imagem do proxy.

1. Clone os dois repositórios **na mesma pasta**, um ao lado do outro.
2. Siga a seção **"Como executar o sistema"** do [README do back-end](https://github.com/p1lloww/TEDUND1BESMATT1GR2_BACK#como-executar-o-sistema): é lá que ficam o `docker-compose.yml`, o `.env` e as variáveis.
3. Abra `https://localhost` e entre com o administrador inicial (`SCEA_ADMIN_EMAIL` e `SCEA_ADMIN_PASSWORD` do `.env` do back-end).

Os comandos ficam só no README do back-end, para não haver duas cópias.

### Desenvolvimento

Pré-requisitos:

- Node.js 22 (o mesmo do pipeline e da imagem de entrega) e npm 10 ou superior;
- o back-end rodando em `http://localhost:8080`, no [modo desenvolvimento](https://github.com/p1lloww/TEDUND1BESMATT1GR2_BACK#modo-desenvolvimento) dele (`docker compose up -d` e `./mvnw spring-boot:run`).

```bash
npm ci       # instala as dependências exatas do package-lock.json
npm start    # ng serve em http://localhost:4200
```

No Windows, caso o PowerShell bloqueie os scripts do npm, use `npm.cmd` no lugar de `npm`.

```
navegador ──▶ http://localhost:4200 (ng serve)
                 ├─▶ /        → telas do Angular
                 └─▶ /api/**  → proxy.conf.json ──▶ http://localhost:8080, sem o /api (back-end)
```

- **Login:** o administrador inicial do `.env` do back-end (`SCEA_ADMIN_EMAIL` e `SCEA_ADMIN_PASSWORD`).
- **E-mails:** o convite do docente e a redefinição de senha não saem para fora. Ficam na caixa do Mailpit, em `http://localhost:8025`, e os links apontam para `http://localhost:4200` (D25, D33).
- **Sem o back-end no ar**, as telas abrem, mas o login e toda chamada a `/api` falham.

## Build de produção

```bash
npm run build
```

O resultado fica em `dist/scea-front/browser`. No modo entrega, quem faz esse build é a imagem do proxy.

## Testes

```bash
npm test -- --watch=false
```

## Identidade visual e componentes

A interface usa o **Angular Material** vestido com a identidade do SCEA. Tudo o que uma tela precisa já está pronto; a referência viva é o **guia de estilo**, que só existe em desenvolvimento:

```
npm start  →  http://localhost:4200/style-guide
```

Ele mostra botões, avisos, selos, formulário, tabela com paginação e diálogo de confirmação montados com os componentes reais, nos temas claro e escuro. Ao criar uma tela, copie de `src/app/features/style-guide/`.

Regras:

- **Cor, espaço, raio e sombra só por token** (`var(--primary)`, `var(--space-4)`...), definidos em `src/styles/_tokens.scss`. Nenhum hexadecimal nos `.scss` das telas: é isso que faz o tema escuro funcionar sozinho.
- **Componentes do Material** para botão (`matButton="filled"`, `"outlined"` ou sem valor), campo (`mat-form-field` com `matInput`, `mat-select`, `matDatepicker`), tabela (`mat-table` dentro de `.table-scroll`, com `mat-paginator`) e diálogo. O tema fica em `src/styles/_material.scss`.
- **Componentes próprios** para o que o Material não tem:

| Para                              | Use                                                                                           |
| --------------------------------- | --------------------------------------------------------------------------------------------- |
| Título da página e ação principal | `<app-page-header title="..." description="...">`                                             |
| Mensagem de retorno               | `<app-alert tone="...">`, com `success`, `warning`, `error` ou `info`                         |
| Status de solicitação ou cadastro | `<app-status-badge [status]="item.status">{{ item.statusLabel }}</app-status-badge>`          |
| Confirmar ação de impacto         | `inject(Confirmation).confirm({ title, message, confirmLabel })`                              |
| Erro de campo vindo do back-end   | `[appFieldErrors]="erros()"` no `matInput` ou `mat-select`, com um `<mat-error>` por mensagem |

- **Classes utilitárias** em `src/styles.scss`: `.card`, `.form-grid`, `.table-scroll`, `.cell-secondary`, `.cell-actions`, `.button-danger`, `.button-small`, `.auth-page` e `.auth-card`.
- **Datas** digitadas como dd/mm/aaaa e **paginador** em português já vêm configurados em `src/app/core/material/`.
- **Tema escuro**: segue o sistema operacional e pode ser trocado pelo botão da barra superior; a escolha fica salva no navegador.

## Arquitetura

O frontend está organizado em features correspondentes aos módulos do backend:

- `academic`: estrutura acadêmica
- `identity`: login, definição e recuperação de senha, acesso negado e o serviço de contas (sem entrada própria no menu)
- `spaces`: espaços, laboratórios, computadores e softwares
- `requests`: reservas e solicitações
- `audit`: auditoria

Cada feature possui suas próprias rotas e é carregada sob demanda com lazy loading.

Os caminhos das rotas são em inglês, como o código (D43): `/academic/professors/new`, `/requests/reservations/:id/edit`, `/spaces/:id`. Os textos da tela continuam em português. A antiga entrada `/identity` redireciona para `/academic/professors`: perfis, convite e redefinição de senha ficam na página do docente.

Os recursos compartilhados com toda a aplicação ficam em `core`. O serviço HTTP-base está localizado em `src/app/core/services/api.service.ts`.

## Autenticação e sessão

O acesso ao sistema começa em `/login` (IDA-06). Os recursos ficam em `src/app/core/auth`:

- `Auth` (`services/auth.service.ts`): chama `POST /api/auth/login` e `POST /api/auth/logout` e guarda a sessão (token, expiração e perfis) no `sessionStorage`, que some ao fechar a aba.
- `authInterceptor`: envia o token em `Authorization: Bearer <token>` nas chamadas protegidas. Login, solicitação de recuperação e definição de senha são endpoints públicos e não recebem o token. Se uma chamada protegida responder `401`, o interceptor limpa a sessão e leva ao login com o aviso de sessão expirada, guardando a rota em que o usuário estava.
- `authGuard` e `roleGuard`: sem sessão, a rota leva ao login (com `returnUrl`); sem o perfil exigido, leva a `/access-denied`.
- `MODULE_ROLES` (`models/module-roles.ts`): perfis que enxergam cada módulo. As rotas e o menu leem daqui.

| Perfil         | Módulos no menu                   |
| -------------- | --------------------------------- |
| `ADMIN`        | Estrutura, Identidade e Auditoria |
| `COLLABORATOR` | Espaços e Solicitações            |
| `USER`         | Solicitações                      |

Os perfis são acumuláveis (RF002): o usuário vê a soma dos módulos de todos os seus perfis.

Guards e menu só organizam a tela. Quem autoriza cada operação é o back-end (RNF022): esconder um item do menu não substitui a verificação do perfil na API.

### Recuperação e definição de senha

A recuperação e a definição de senha são realizadas por páginas públicas:

- `/forgot-password`: solicita um link de redefinição pelo e-mail;
- `/set-password?token=...`: permite criar uma senha utilizando o token recebido;
- `/esqueci-senha` e `/definir-senha`: endereços antigos, que redirecionam para os dois acima mantendo o `token`, para os convites já enviados continuarem funcionando (D43).

A página de definição de senha atende tanto ao primeiro acesso por convite quanto à redefinição de uma senha existente. O frontend envia o token e a nova senha para o backend, sem armazenar o token na sessão.

A solicitação de recuperação sempre apresenta a mesma mensagem neutra:

> Se existir uma conta ativa para este e-mail, enviaremos um link para redefinir a senha.

Esse comportamento evita revelar se determinado e-mail está cadastrado no sistema. Links inválidos, expirados ou já utilizados apresentam uma mensagem de erro e oferecem acesso à solicitação de um novo link.

Após definir a senha com sucesso, o usuário é redirecionado para o login e recebe uma confirmação visual.

Endpoints utilizados:

- `POST /api/auth/password/forgot`;
- `POST /api/auth/password`.

As regras de validade do token e segurança da senha são responsabilidade do backend, conforme o RNF022.

## Ambientes

As URLs da API são configuradas nos arquivos:

- `src/environments/environment.development.ts`
- `src/environments/environment.ts`

Nos dois ambientes a API é chamada em `/api`, na mesma origem do front, o que dispensa CORS no navegador:

- **Desenvolvimento:** o `ng serve` usa o `proxy.conf.json`, que repassa `/api/**` para `http://localhost:8080` retirando o prefixo `/api` (`/api/auth/login` chega ao back como `/auth/login`). O back-end precisa estar rodando na porta 8080.
- **Produção:** o proxy reverso Nginx (decisão D23, card GES-09) serve o build do Angular e repassa `/api/**` ao back-end, também retirando o prefixo `/api`.

## Responsabilidades

O frontend é responsável pela apresentação e coleta de informações. Regras de negócio e validações devem permanecer no backend, conforme o RNF022.

## Componentes compartilhados e padrões da interface

A aplicação possui recursos compartilhados para manter o comportamento e a apresentação consistentes entre as funcionalidades.

### Responsividade

O layout principal foi preparado para desktop, tablet e celular. Em telas menores, a navegação é reorganizada verticalmente para evitar estouro horizontal e facilitar o uso por toque.

### Localização pt-BR

A aplicação utiliza a localização `pt-BR` como padrão.

Recursos disponíveis:

- `DatePtBrPipe`: apresenta datas no formato `dd/MM/yyyy`.
- `TimePtBrPipe`: apresenta horários no formato de 24 horas `HH:mm`.
- `PhoneMask`: apresenta telefones com máscara brasileira.
- O valor enviado pelo campo de telefone permanece contendo somente 10 ou 11 dígitos.

Exemplo de telefone exibido:

```text
(71) 99999-9999
```

Valor mantido no formulário e enviado para a API:

```text
71999999999
```

### Campo de formulário

O componente `FormField` fornece uma estrutura reutilizável para:

- apresentar o nome do campo;
- identificar campos obrigatórios;
- apresentar textos de orientação;
- exibir mensagens de erro em português próximas ao campo;
- receber erros de validação retornados pelo backend.

O `id` do campo projetado deve ser igual ao `inputId` do componente. Assim o `FormField` liga o campo às mensagens (`aria-describedby`) e o marca como inválido (`aria-invalid`) quando há erro, para que o leitor de tela leia o erro ao entrar no campo:

```html
<app-form-field label="E-mail" inputId="email" [required]="true" [errors]="emailErrors()">
  <input id="email" type="email" formControlName="email" />
</app-form-field>
```

As regras de negócio e validações continuam sendo responsabilidade do backend, conforme a RNF022.

### Erros retornados pela API

A função `getFieldErrors` permite selecionar as mensagens relacionadas a um campo específico no retorno da API.

Alguns erros valem para a requisição inteira e chegam sem `field` (por exemplo, horário de fim anterior ao de início). A função `getGeneralErrors` devolve essas mensagens, que devem ser exibidas no topo do formulário.

Exemplo de resposta:

```json
{
  "status": 400,
  "error": "Requisição inválida",
  "message": "Há campos inválidos na requisição.",
  "path": "/institutions",
  "timestamp": "2026-10-05T17:30:00-03:00",
  "fields": [
    {
      "field": "email",
      "message": "E-mail inválido."
    }
  ]
}
```

### Confirmação de ações

O componente `ConfirmationDialog` fornece uma caixa de confirmação reutilizável para ações de impacto, como exclusão, cancelamento ou alteração importante.

O componente permite configurar:

- título;
- mensagem;
- lista opcional dos itens afetados (`details`), como as reservas de um espaço que será inativado;
- texto dos botões;
- aparência da ação de confirmação;
- eventos de confirmação e cancelamento.

### Verificação do projeto

Para verificar o estilo e os erros comuns de código (ESLint):

```bash
npm run lint
```

Para executar os testes:

```bash
npm test -- --watch=false
```

Para gerar a compilação de produção:

```bash
npm run build
```

No Windows, caso o PowerShell bloqueie os scripts do npm, utilize `npm.cmd` no lugar de `npm`.

## Pipeline (CI)

Todo PR, e todo push na `main`, roda o workflow [CI](.github/workflows/ci.yml) no GitHub Actions:

```
PR aberto ou atualizado
   │
   ▼
npm ci (dependências com cache)
   │
   ▼
ng lint ──▶ ng test ──▶ ng build (produção)
   │           │             │
 ESLint     testes do     compila e checa os
            repositório   limites de tamanho (budgets)
```

Os passos rodam em sequência: se um falha, os seguintes não rodam. Não há meta de cobertura de testes no front.

Como ler o resultado no PR:

- **Check "CI / Lint, testes e build"** no fim do PR: verde significa que o lint passou, todos os testes passaram e a compilação de produção foi gerada. Vermelho bloqueia o merge, porque o check é obrigatório na `main`.
- **Se ficou vermelho**, clique em _Details_ e abra o passo que falhou:
  - **Lint**: lista arquivo, linha e regra violada. Reproduza com `npm run lint`.
  - **Testes**: procure `FAIL` para achar o teste que quebrou. Reproduza com `npm test -- --watch=false`.
  - **Build de produção**: erro de compilação do TypeScript/template ou estouro de budget. Reproduza com `npm run build`.
