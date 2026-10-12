import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';

import { FieldErrors } from './field-errors.directive';

@Component({
  imports: [FieldErrors, MatError, MatFormField, MatInput, MatLabel, ReactiveFormsModule],
  template: `
    <mat-form-field>
      <mat-label>E-mail</mat-label>
      <input matInput [formControl]="email" [appFieldErrors]="errors()" />

      @for (error of errors(); track error) {
        <mat-error>{{ error }}</mat-error>
      }
    </mat-form-field>
  `,
})
class Host {
  readonly email = new FormControl('maria@ucsal.br');
  readonly errors = signal<string[]>([]);
}

describe('FieldErrors', () => {
  it('should show no error while there are no messages', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('mat-error')).toBeNull();
    expect(page.querySelector('input')?.getAttribute('aria-invalid')).toBe('false');
  });

  it('should show a back-end message even though the control is valid', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();

    fixture.componentInstance.errors.set(['Já existe uma conta com este e-mail.']);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance.email.valid).toBe(true);
    expect(page.querySelector('mat-error')?.textContent).toContain(
      'Já existe uma conta com este e-mail.',
    );
    expect(page.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('should leave the error state when the messages are cleared', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.errors.set(['Informe o e-mail.']);
    await fixture.whenStable();

    fixture.componentInstance.errors.set([]);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('mat-error')).toBeNull();
    expect(page.querySelector('input')?.getAttribute('aria-invalid')).toBe('false');
  });
});
