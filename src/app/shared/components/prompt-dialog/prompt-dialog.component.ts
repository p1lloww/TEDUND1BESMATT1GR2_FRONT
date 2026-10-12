import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { finalize, Observable } from 'rxjs';

import { FieldErrors } from '../../directives/field-errors.directive';
import { fieldMessages, generalMessage, readApiError } from '../../forms/field-messages';
import { ApiError } from '../../models/api-error';
import { Alert } from '../alert/alert.component';

export interface PromptOptions<T> {
  title: string;
  /** Explicação opcional acima do campo. */
  message?: string;
  label: string;
  initialValue?: string;
  confirmLabel: string;
  /** Nome do campo no corpo da requisição, para o erro do back-end aparecer junto ao campo. */
  field: string;
  /** Mensagem da tela quando o campo fica vazio. */
  requiredMessage: string;
  maxLength?: number;
  /** Texto longo (motivo, justificativa): usa uma área de texto. */
  multiline?: boolean;
  /** danger para ações destrutivas; primary (padrão) para as demais. */
  tone?: 'primary' | 'danger';
  /** A chamada que grava o valor. O diálogo só fecha quando ela dá certo. */
  submit: (value: string) => Observable<T>;
}

/** Conteúdo do diálogo de um campo só. Abra pelo serviço Prompt, não direto. */
@Component({
  selector: 'app-prompt-dialog',
  imports: [
    Alert,
    FieldErrors,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    ReactiveFormsModule,
  ],
  templateUrl: './prompt-dialog.component.html',
  styleUrl: './prompt-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PromptDialog<T> {
  protected readonly options = inject<PromptOptions<T>>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<PromptDialog<T>, T>>(MatDialogRef);

  protected readonly control = new FormControl(this.options.initialValue ?? '', {
    nonNullable: true,
    validators: [Validators.required],
  });

  // O <form> precisa de um grupo para o Angular emitir o ngSubmit (Enter e botão de enviar).
  protected readonly form = new FormGroup({ value: this.control });

  protected readonly isSubmitting = signal(false);
  protected readonly generalError = signal('');
  private readonly apiError = signal<ApiError | null>(null);

  protected errors(): string[] {
    return fieldMessages(this.control, this.apiError(), this.options.field, {
      required: this.options.requiredMessage,
    });
  }

  protected submit(): void {
    const value = this.control.value.trim();
    this.control.setValue(value);
    this.generalError.set('');
    this.apiError.set(null);

    if (this.control.invalid) {
      this.control.markAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    this.options
      .submit(value)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (result) => this.dialogRef.close(result),
        error: (error: HttpErrorResponse) => {
          this.apiError.set(readApiError(error));
          this.generalError.set(
            generalMessage(
              error,
              [this.options.field],
              'Não foi possível salvar. Tente novamente.',
            ),
          );
        },
      });
  }
}
