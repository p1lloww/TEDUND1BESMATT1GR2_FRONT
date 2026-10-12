import { Directive, effect, inject, input } from '@angular/core';
import { MatInput } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';

/**
 * Põe o campo do Material em estado de erro sempre que houver mensagens, venham elas da
 * validação da tela ou do back-end (que não invalida o FormControl). Sem isso, o <mat-error>
 * de um erro do back-end fica escondido.
 *
 * <input matInput formControlName="email" [appFieldErrors]="emailErrors()" />
 * @for (error of emailErrors(); track error) { <mat-error>{{ error }}</mat-error> }
 */
@Directive({
  selector: '[appFieldErrors]',
})
export class FieldErrors {
  readonly messages = input.required<readonly string[]>({ alias: 'appFieldErrors' });

  private readonly control =
    inject(MatInput, { self: true, optional: true }) ??
    inject(MatSelect, { self: true, optional: true });

  constructor() {
    if (!this.control) {
      throw new Error('appFieldErrors só funciona em um campo com matInput ou em um mat-select.');
    }

    const control = this.control;

    control.errorStateMatcher = {
      isErrorState: () => this.messages().length > 0,
    };

    effect(() => {
      this.messages();
      control.updateErrorState();
    });
  }
}
