import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormField } from './form-field.component';

describe('FormField', () => {
  let component: FormField;
  let fixture: ComponentFixture<FormField>;

  beforeEach(() => {
    fixture = TestBed.createComponent(FormField);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('label', 'E-mail');
    fixture.componentRef.setInput('inputId', 'email');
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should mark a required field', () => {
    fixture.componentRef.setInput('required', true);
    fixture.detectChanges();

    const requiredMarker = fixture.nativeElement.querySelector('.form-field__required');

    expect(requiredMarker?.textContent).toContain('*');
  });

  it('should display backend errors next to the field', () => {
    fixture.componentRef.setInput('errors', ['Campo obrigatório.', 'E-mail inválido.']);
    fixture.detectChanges();

    const errors = fixture.nativeElement.querySelectorAll('.form-field__errors li');

    expect(errors).toHaveLength(2);
    expect(errors[0].textContent).toContain('Campo obrigatório.');
    expect(errors[1].textContent).toContain('E-mail inválido.');
  });
});

@Component({
  imports: [FormField],
  template: `
    <app-form-field label="E-mail" inputId="email" [hint]="hint()" [errors]="errors()">
      <input id="email" />
    </app-form-field>
  `,
})
class FormFieldHost {
  readonly hint = signal('');
  readonly errors = signal<readonly string[]>([]);
}

describe('FormField accessibility', () => {
  let fixture: ComponentFixture<FormFieldHost>;
  let input: HTMLInputElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(FormFieldHost);
    await fixture.whenStable();
    input = fixture.nativeElement.querySelector('input');
  });

  it('should link the projected input to the backend errors', async () => {
    fixture.componentInstance.errors.set(['E-mail inválido.']);
    await fixture.whenStable();

    expect(input.getAttribute('aria-describedby')).toBe('email-errors');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.querySelector('#email-errors')).not.toBeNull();
  });

  it('should link the projected input to the hint when there are no errors', async () => {
    fixture.componentInstance.hint.set('Use o e-mail institucional.');
    await fixture.whenStable();

    expect(input.getAttribute('aria-describedby')).toBe('email-hint');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('should clear the attributes when the errors are gone', async () => {
    fixture.componentInstance.errors.set(['E-mail inválido.']);
    await fixture.whenStable();
    fixture.componentInstance.errors.set([]);
    await fixture.whenStable();

    expect(input.hasAttribute('aria-describedby')).toBe(false);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });
});
