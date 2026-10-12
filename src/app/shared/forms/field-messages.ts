import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl } from '@angular/forms';

import { ApiError, getFieldErrors } from '../models/api-error';

/** Corpo de erro do back-end, ou null quando a resposta não veio no formato ApiError. */
export function readApiError(error: HttpErrorResponse): ApiError | null {
  const body = error.error as Partial<ApiError> | null | undefined;

  return body && typeof body === 'object' && typeof body.message === 'string'
    ? (body as ApiError)
    : null;
}

/**
 * Mensagens de um campo: a do primeiro validador da tela que falhou (só depois que o campo foi
 * tocado) seguida das que o back-end devolveu para ele. A validação que vale é a do back-end
 * (RNF022); os validadores da tela só evitam uma ida ao servidor por campo vazio.
 */
export function fieldMessages(
  control: AbstractControl,
  apiError: ApiError | null,
  field: string,
  messages: Readonly<Record<string, string>>,
): string[] {
  const fromApi = getFieldErrors(apiError, field);

  if (!control.touched || !control.errors) {
    return fromApi;
  }

  const failed = Object.keys(messages).find((validator) => control.hasError(validator));

  return failed ? [messages[failed], ...fromApi] : fromApi;
}

/** Mensagem geral de uma falha: a do back-end quando ela não é de um campo, senão a de reserva. */
export function generalMessage(
  error: HttpErrorResponse,
  fields: readonly string[],
  fallback: string,
): string {
  if (error.status === 0) {
    return 'Não foi possível conectar ao servidor. Tente novamente.';
  }

  const apiError = readApiError(error);

  if (!apiError) {
    return fallback;
  }

  const hasKnownFieldError = fields.some((field) => getFieldErrors(apiError, field).length > 0);

  return hasKnownFieldError ? '' : apiError.message || fallback;
}
