import { PageResponse } from '../../../shared/models/page';

/** Página no formato único do back-end, para as listas da análise do colaborador. */
export function pageOf<T>(content: T[], page = 0, totalElements = content.length): PageResponse<T> {
  return { content, page, size: 20, totalElements, totalPages: Math.ceil(totalElements / 20) };
}

export const CONFLICT = { status: 409, statusText: 'Conflict' };
export const UNPROCESSABLE = { status: 422, statusText: 'Unprocessable Entity' };
