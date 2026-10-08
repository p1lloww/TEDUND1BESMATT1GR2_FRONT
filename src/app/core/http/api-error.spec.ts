import { HttpErrorResponse } from '@angular/common/http';

import { toApiError } from './api-error';

describe('toApiError', () => {
  it('retorna o corpo quando ele segue o formato ApiError', () => {
    const body = {
      status: 400,
      error: 'Requisição inválida',
      message: 'Há campos inválidos na requisição.',
      fields: [{ field: 'email', message: 'E-mail inválido.' }],
    };
    const result = toApiError(new HttpErrorResponse({ status: 400, error: body }));
    expect(result).toEqual(body);
  });

  it('informa falha de conexão quando o status é 0', () => {
    const result = toApiError(new HttpErrorResponse({ status: 0 }));
    expect(result.message).toContain('conectar ao servidor');
  });

  it('usa mensagem padrão em português quando não há corpo', () => {
    expect(toApiError(new HttpErrorResponse({ status: 403 })).message).toContain('permissão');
    expect(toApiError(new HttpErrorResponse({ status: 500 })).message).toContain('servidor');
  });

  it('prioriza a mensagem alternativa por status', () => {
    const result = toApiError(new HttpErrorResponse({ status: 401 }), {
      401: 'Login ou senha inválidos.',
    });
    expect(result.message).toBe('Login ou senha inválidos.');
  });

  it('trata erros que não são HTTP', () => {
    expect(toApiError(new Error('x')).message).toContain('inesperado');
  });
});
