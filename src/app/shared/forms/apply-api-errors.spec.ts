import { FormControl, FormGroup } from '@angular/forms';

import { applyApiErrors } from './apply-api-errors';

describe('applyApiErrors', () => {
  const buildForm = () => new FormGroup({ email: new FormControl(''), phone: new FormControl('') });

  it('associa cada mensagem ao campo correspondente', () => {
    const form = buildForm();
    const result = applyApiErrors(form, {
      status: 400,
      error: 'Requisição inválida',
      message: 'Há campos inválidos na requisição.',
      fields: [{ field: 'email', message: 'E-mail inválido.' }],
    });
    expect(result).toBeNull();
    expect(form.controls.email.errors).toEqual({ server: 'E-mail inválido.' });
    expect(form.controls.email.touched).toBe(true);
    expect(form.controls.phone.errors).toBeNull();
  });

  it('devolve a mensagem geral quando o erro não é de campo', () => {
    const form = buildForm();
    const result = applyApiErrors(form, {
      status: 422,
      error: 'Regra de negócio',
      message: 'A IES informada está inativa.',
    });
    expect(result).toBe('A IES informada está inativa.');
  });

  it('devolve as mensagens de campos inexistentes no formulário', () => {
    const form = buildForm();
    const result = applyApiErrors(form, {
      status: 409,
      error: 'Conflito',
      message: 'Conflito',
      fields: [{ field: 'acronym', message: 'Já existe uma IES com esta sigla.' }],
    });
    expect(result).toBe('Já existe uma IES com esta sigla.');
  });

  it('remove o erro do servidor quando o valor muda', () => {
    const form = buildForm();
    applyApiErrors(form, {
      status: 400,
      error: 'x',
      message: 'x',
      fields: [{ field: 'email', message: 'E-mail inválido.' }],
    });
    form.controls.email.setValue('a@b.com');
    expect(form.controls.email.errors).toBeNull();
  });
});
