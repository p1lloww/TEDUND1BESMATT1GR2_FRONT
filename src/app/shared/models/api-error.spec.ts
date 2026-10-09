import { ApiError, getFieldErrors } from './api-error';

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
    expect(getFieldErrors(apiError, 'email')).toEqual([
      'E-mail inválido.',
      'Campo obrigatório.',
    ]);
  });

  it('should return an empty list for a field without errors', () => {
    expect(getFieldErrors(apiError, 'phone')).toEqual([]);
  });

  it('should return an empty list when the API error is absent', () => {
    expect(getFieldErrors(null, 'email')).toEqual([]);
  });
});