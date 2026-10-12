import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, Validators } from '@angular/forms';

import { ApiError } from '../models/api-error';
import { fieldMessages, generalMessage, readApiError } from './field-messages';

const REQUIRED = { required: 'Informe a sigla.' };

function apiError(fields?: ApiError['fields'], message = 'Requisição inválida.'): ApiError {
  return {
    status: 400,
    error: 'Requisição inválida',
    message,
    path: '/institutions',
    timestamp: '2026-10-12T12:00:00Z',
    fields,
  };
}

describe('fieldMessages', () => {
  it('should stay quiet about an untouched field', () => {
    const control = new FormControl('', Validators.required);

    expect(fieldMessages(control, null, 'acronym', REQUIRED)).toEqual([]);
  });

  it('should show the screen message once the field was touched', () => {
    const control = new FormControl('', Validators.required);
    control.markAsTouched();

    expect(fieldMessages(control, null, 'acronym', REQUIRED)).toEqual(['Informe a sigla.']);
  });

  it('should show what the back-end said about the field even when the control is valid', () => {
    const control = new FormControl('UCSAL', Validators.required);
    const error = apiError([{ field: 'acronym', message: 'Já existe uma IES com esta sigla.' }]);

    expect(fieldMessages(control, error, 'acronym', REQUIRED)).toEqual([
      'Já existe uma IES com esta sigla.',
    ]);
  });

  it('should ignore messages that belong to another field', () => {
    const control = new FormControl('UCSAL');
    const error = apiError([{ field: 'name', message: 'Campo obrigatório.' }]);

    expect(fieldMessages(control, error, 'acronym', REQUIRED)).toEqual([]);
  });
});

describe('readApiError', () => {
  it('should read the body in the ApiError format', () => {
    const body = apiError();

    expect(readApiError(new HttpErrorResponse({ status: 400, error: body }))).toBe(body);
  });

  it('should return null for a body in another format', () => {
    expect(readApiError(new HttpErrorResponse({ status: 502, error: '<html></html>' }))).toBeNull();
    expect(readApiError(new HttpErrorResponse({ status: 0, error: null }))).toBeNull();
  });
});

describe('generalMessage', () => {
  it('should use the back-end message when the error is not about a field of the form', () => {
    const error = new HttpErrorResponse({
      status: 422,
      error: apiError(undefined, 'A IES tem CAs ativos (Escola de Engenharia).'),
    });

    expect(generalMessage(error, ['acronym'], 'Não foi possível salvar.')).toBe(
      'A IES tem CAs ativos (Escola de Engenharia).',
    );
  });

  it('should be empty when the error is already shown next to a field', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: apiError([{ field: 'acronym', message: 'Já existe uma IES com esta sigla.' }]),
    });

    expect(generalMessage(error, ['acronym'], 'Não foi possível salvar.')).toBe('');
  });

  it('should fall back when the server gave no readable answer', () => {
    const error = new HttpErrorResponse({ status: 500, error: null });

    expect(generalMessage(error, [], 'Não foi possível salvar.')).toBe('Não foi possível salvar.');
  });

  it('should say when the server could not be reached', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(generalMessage(error, [], 'Não foi possível salvar.')).toBe(
      'Não foi possível conectar ao servidor. Tente novamente.',
    );
  });
});
