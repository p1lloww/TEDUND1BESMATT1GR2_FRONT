import { HttpErrorResponse } from '@angular/common/http';

export interface FieldMessage {
  field: string;
  message: string;
}

export interface ApiError {
  status: number;
  error: string;
  message: string;
  path?: string;
  timestamp?: string;
  fields?: FieldMessage[];
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Requisição inválida.',
  401: 'Sua sessão expirou ou é inválida. Entre novamente.',
  403: 'Você não tem permissão para realizar esta ação.',
  404: 'Registro não encontrado.',
  409: 'A operação não pôde ser concluída por conflito com outro registro.',
  422: 'A operação não atende às regras do sistema.',
};

const CONNECTION_MESSAGE =
  'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
const SERVER_MESSAGE = 'Ocorreu um erro no servidor. Tente novamente em alguns instantes.';
const UNEXPECTED_MESSAGE = 'Ocorreu um erro inesperado. Tente novamente.';

function isApiErrorBody(body: unknown): body is ApiError {
  if (typeof body !== 'object' || body === null) {
    return false;
  }
  const candidate = body as Record<string, unknown>;
  return typeof candidate['status'] === 'number' && typeof candidate['message'] === 'string';
}

export function toApiError(error: unknown, fallbacks: Record<number, string> = {}): ApiError {
  if (!(error instanceof HttpErrorResponse)) {
    return { status: 0, error: 'Erro', message: UNEXPECTED_MESSAGE };
  }
  if (isApiErrorBody(error.error)) {
    return error.error;
  }
  if (error.status === 0) {
    return { status: 0, error: 'Sem conexão', message: CONNECTION_MESSAGE };
  }
  const message =
    fallbacks[error.status] ??
    DEFAULT_MESSAGES[error.status] ??
    (error.status >= 500 ? SERVER_MESSAGE : UNEXPECTED_MESSAGE);
  return { status: error.status, error: 'Erro', message };
}
