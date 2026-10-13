import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MatChipGrid,
  MatChipInput,
  MatChipInputEvent,
  MatChipRemove,
  MatChipRow,
} from '@angular/material/chips';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { finalize } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import {
  fieldMessages,
  generalMessage,
  readApiError,
} from '../../../../shared/forms/field-messages';
import { ApiError, getFieldErrors } from '../../../../shared/models/api-error';
import { InstalledSoftware, LICENSE_TYPE_OPTIONS, LicenseType } from '../../models/space';
import { Spaces } from '../../services/spaces.service';

export interface SoftwareDialogData {
  labId: string;
  /** Ausente no registro de um software novo. */
  software?: InstalledSoftware;
}

const FIELDS = ['name', 'downloadUrl', 'licenseType', 'purpose', 'subjects'] as const;
type Field = Exclude<(typeof FIELDS)[number], 'subjects'>;

const MESSAGES: Record<Field, Record<string, string>> = {
  name: { required: 'Informe o nome do software.' },
  downloadUrl: { required: 'Informe a URL de download.' },
  licenseType: { required: 'Escolha o tipo do software.' },
  purpose: { required: 'Informe o objetivo do uso.' },
};

/**
 * Registro e edição de um software do laboratório (RF027, RF028). Abra pelo serviço
 * SoftwareEditor, não direto. O diálogo fica aberto enquanto o back-end recusar os dados.
 */
@Component({
  selector: 'app-software-dialog',
  imports: [
    Alert,
    FieldErrors,
    MatButton,
    MatChipGrid,
    MatChipInput,
    MatChipRemove,
    MatChipRow,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    ReactiveFormsModule,
  ],
  templateUrl: './software-dialog.component.html',
  styleUrl: './software-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SoftwareDialog {
  private readonly data = inject<SoftwareDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef =
    inject<MatDialogRef<SoftwareDialog, InstalledSoftware>>(MatDialogRef);
  private readonly spaces = inject(Spaces);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly isEditing = this.data.software !== undefined;
  protected readonly licenseOptions = LICENSE_TYPE_OPTIONS;
  protected readonly separators = [ENTER, COMMA];

  protected readonly form = this.formBuilder.nonNullable.group({
    name: [this.data.software?.name ?? '', [Validators.required]],
    downloadUrl: [this.data.software?.downloadUrl ?? '', [Validators.required]],
    licenseType: [(this.data.software?.licenseType ?? '') as LicenseType | '', Validators.required],
    purpose: [this.data.software?.purpose ?? '', [Validators.required]],
  });

  protected readonly subjects = signal<string[]>([...(this.data.software?.subjects ?? [])]);

  protected readonly isSubmitting = signal(false);
  protected readonly generalError = signal('');
  private readonly apiError = signal<ApiError | null>(null);

  protected errors(field: Field): string[] {
    return fieldMessages(this.form.controls[field], this.apiError(), field, MESSAGES[field]);
  }

  protected subjectErrors(): string[] {
    return getFieldErrors(this.apiError(), 'subjects');
  }

  protected addSubject(event: MatChipInputEvent): void {
    this.addSubjectName(event.value);
    event.chipInput.clear();
  }

  protected removeSubject(subject: string): void {
    this.subjects.update((subjects) => subjects.filter((current) => current !== subject));
  }

  protected submit(pendingSubject = ''): void {
    // A disciplina digitada e ainda não confirmada com Enter também entra.
    this.addSubjectName(pendingSubject);
    this.generalError.set('');
    this.apiError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const software = {
      name: value.name.trim(),
      downloadUrl: value.downloadUrl.trim(),
      licenseType: value.licenseType as LicenseType,
      purpose: value.purpose.trim(),
      subjects: this.subjects(),
    };
    const request = this.data.software
      ? this.spaces.updateSoftware(this.data.labId, this.data.software.id, software)
      : this.spaces.registerSoftware(this.data.labId, software);

    this.isSubmitting.set(true);

    request.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: (saved) => this.dialogRef.close(saved),
      error: (error: HttpErrorResponse) => {
        this.apiError.set(readApiError(error));
        this.generalError.set(
          generalMessage(error, FIELDS, 'Não foi possível salvar o software. Tente novamente.'),
        );
      },
    });
  }

  private addSubjectName(value: string): void {
    const name = value.trim();

    if (name && !this.subjects().includes(name)) {
      this.subjects.update((subjects) => [...subjects, name]);
    }
  }
}
