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

    const requiredMarker = fixture.nativeElement.querySelector(
      '.form-field__required',
    );

    expect(requiredMarker?.textContent).toContain('*');
  });

  it('should display backend errors next to the field', () => {
    fixture.componentRef.setInput('errors', [
      'Campo obrigatório.',
      'E-mail inválido.',
    ]);
    fixture.detectChanges();

    const errors = fixture.nativeElement.querySelectorAll(
      '.form-field__errors li',
    );

    expect(errors).toHaveLength(2);
    expect(errors[0].textContent).toContain('Campo obrigatório.');
    expect(errors[1].textContent).toContain('E-mail inválido.');
  });
});