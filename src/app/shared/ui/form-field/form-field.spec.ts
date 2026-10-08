import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { PhoneMaskDirective } from '../../directives/phone-mask.directive';
import { FormField } from './form-field';

@Component({
  imports: [FormField, ReactiveFormsModule, PhoneMaskDirective],
  template: `
    <app-form-field label="Telefone" inputId="phone" [control]="phone" [required]="true">
      <input id="phone" appPhoneMask [formControl]="phone" />
    </app-form-field>
  `,
})
class Host {
  readonly phone = new FormControl('', { nonNullable: true, validators: [Validators.required] });
}

describe('FormField', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return fixture;
  }

  it('marca o campo obrigatório', async () => {
    const fixture = await render();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.field__required')).not.toBeNull();
    expect(element.querySelector('.visually-hidden')?.textContent).toContain('obrigatório');
    expect(element.querySelector('input')?.getAttribute('aria-required')).toBe('true');
  });

  it('exibe o erro do back junto ao campo', async () => {
    const fixture = await render();
    fixture.componentInstance.phone.setErrors({ server: 'Informe DDD + número, só dígitos.' });
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.field__error')?.textContent).toContain('Informe DDD');
    expect(element.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('mostra campo obrigatório apenas depois de tocado', async () => {
    const fixture = await render();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.field__error')).toBeNull();
    fixture.componentInstance.phone.markAsTouched();
    await fixture.whenStable();
    expect(element.querySelector('.field__error')?.textContent).toContain('Campo obrigatório.');
  });

  it('aplica a máscara de telefone e guarda só os dígitos', async () => {
    const fixture = await render();
    const input = (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    input.value = '71999998888';
    input.dispatchEvent(new Event('input'));
    expect(input.value).toBe('(71) 99999-8888');
    expect(fixture.componentInstance.phone.value).toBe('71999998888');
    fixture.componentInstance.phone.setValue('7133334444');
    expect(input.value).toBe('(71) 3333-4444');
  });
});
