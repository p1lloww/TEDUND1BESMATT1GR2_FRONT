import { ApiError, getFieldErrors, getGeneralErrors } from './api-error';

describe('getFieldErrors', () => {
  const apiError: ApiError = {
    status: 400,
    error: 'Requisição inválida',
    message: 'Há campos inválidos na requisição.',
    path: '/institutions',
    timestamp: '2026-10-05T17:30:00-03:00',
    fields: [
      { field: 'email', message: 'E-mail inválido.' },
      { field: 'email', message: 'Campo obrigatório.' },
      { field: 'acronym', message: 'Campo obrigatório.' },
    ],
  };

  it('should return all errors belonging to a field', () => {
    expect(getFieldErrors(apiError, 'email')).toEqual(['E-mail inválido.', 'Campo obrigatório.']);
  });

  it('should return an empty list for a field without errors', () => {
    expect(getFieldErrors(apiError, 'phone')).toEqual([]);
  });

  it('should return an empty list when the API error is absent', () => {
    expect(getFieldErrors(null, 'email')).toEqual([]);
  });
});

describe('getGeneralErrors', () => {
  const apiError: ApiError = {
    status: 400,
    error: 'Requisição inválida',
    message: 'Há campos inválidos na requisição.',
    path: '/reservations',
    timestamp: '2026-10-05T17:30:00-03:00',
    fields: [
      { message: 'O horário de fim deve ser posterior ao de início.' },
      { field: 'spaceId', message: 'Campo obrigatório.' },
    ],
  };

  it('should return only the errors without a field', () => {
    expect(getGeneralErrors(apiError)).toEqual([
      'O horário de fim deve ser posterior ao de início.',
    ]);
  });

  it('should not mix general errors into a field', () => {
    expect(getFieldErrors(apiError, 'spaceId')).toEqual(['Campo obrigatório.']);
  });

  it('should return an empty list when the API error is absent', () => {
    expect(getGeneralErrors(undefined)).toEqual([]);
  });
});
