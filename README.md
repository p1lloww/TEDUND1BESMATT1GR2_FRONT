# SCEA Frontend

Frontend do Sistema de Controle de Espaços Acadêmicos (SCEA), desenvolvido em Angular.

## Requisitos

- Node.js 22.22.3 ou superior
- npm 11 ou superior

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

Em desenvolvimento, a API utiliza `http://localhost:8080`. Em produção, utiliza `/api`.

## Responsabilidades

O frontend é responsável pela apresentação e coleta de informações. Regras de negócio e validações devem permanecer no backend, conforme o RNF022.