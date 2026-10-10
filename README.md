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
- texto dos botões;
- aparência da ação de confirmação;
- eventos de confirmação e cancelamento.

### Verificação do projeto

Para executar os testes:

```bash
npm test -- --watch=false
```

Para gerar a compilação de produção:

```bash
npm run build
```

No Windows, caso o PowerShell bloqueie os scripts do npm, utilize `npm.cmd` no lugar de `npm`.
