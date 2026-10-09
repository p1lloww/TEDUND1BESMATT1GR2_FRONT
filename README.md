# SCEA Frontend

Frontend do Sistema de Controle de Espaços Acadêmicos (SCEA), desenvolvido em Angular.

## Requisitos

- Node.js 22.22.3 ou superior
- npm 10 ou superior

## Instalação

```bash
npm install
```

No Windows, caso o PowerShell bloqueie os scripts do npm, utilize:

```powershell
npm.cmd install
```

## Execução em desenvolvimento

```bash
npm start
```

Ou, no Windows:

```powershell
npm.cmd start
```

A aplicação ficará disponível em `http://localhost:4200`.

## Build de produção

```bash
npm run build
```

## Testes

```bash
npm test -- --watch=false
```

## Arquitetura

O frontend está organizado em features correspondentes aos módulos do backend:

- `academic`: estrutura acadêmica
- `identity`: identidade e acesso
- `spaces`: espaços, laboratórios, computadores e softwares
- `requests`: reservas e solicitações
- `audit`: auditoria

Cada feature possui suas próprias rotas e é carregada sob demanda com lazy loading.

Os recursos compartilhados com toda a aplicação ficam em `core`. O serviço HTTP-base está localizado em `src/app/core/services/api.service.ts`.

## Ambientes

As URLs da API são configuradas nos arquivos:

- `src/environments/environment.development.ts`
- `src/environments/environment.ts`

Nos dois ambientes a API é chamada em `/api`, na mesma origem do front, o que dispensa CORS no navegador:

- **Desenvolvimento:** o `ng serve` usa o `proxy.conf.json`, que repassa `/api/**` para `http://localhost:8080` retirando o prefixo `/api` (`/api/auth/login` chega ao back como `/auth/login`). O back-end precisa estar rodando na porta 8080.
- **Produção:** o proxy reverso Nginx (decisão D23, card GES-09) serve o build do Angular e repassa `/api/**` ao back-end, também retirando o prefixo `/api`.

## Responsabilidades

O frontend é responsável pela apresentação e coleta de informações. Regras de negócio e validações devem permanecer no backend, conforme o RNF022.