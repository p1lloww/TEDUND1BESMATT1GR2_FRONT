import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, of } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import {
  fieldMessages,
  generalMessage,
  readApiError,
} from '../../../../shared/forms/field-messages';
import { ApiError, getFieldErrors } from '../../../../shared/models/api-error';
import { LICENSE_TYPE_OPTIONS, LicenseType } from '../../../spaces/models/space';
import { SoftwareItemData, SoftwareRequest } from '../../models/software-request';
import { SoftwareRequests } from '../../services/software-requests.service';

const ITEM_FIELDS = ['softwareName', 'downloadUrl', 'licenseType', 'purpose'] as const;
type ItemField = (typeof ITEM_FIELDS)[number];

const ITEM_MESSAGES: Record<ItemField, Record<string, string>> = {
  softwareName: { required: 'Informe o nome do software.' },
  downloadUrl: { required: 'Informe a URL de download.' },
  licenseType: { required: 'Escolha o tipo do software.' },
  purpose: { required: 'Informe o objetivo do uso.' },
};

interface LabOption {
  id: string;
  label: string;
}

/** Cadastro e edição da solicitação de software (RF044, RF045). Sem `id` na rota é cadastro. */
@Component({
  selector: 'app-software-request-form',
  imports: [
    Alert,
    FieldErrors,
    MatButton,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    PageHeader,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './software-request-form.component.html',
  styleUrl: './software-request-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SoftwareRequestForm implements OnInit {
  private readonly softwareRequests = inject(SoftwareRequests);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly isEditing = this.id !== null;
  protected readonly backLink = this.id ? ['/requests/software', this.id] : ['/requests/software'];
  protected readonly licenseOptions = LICENSE_TYPE_OPTIONS;

  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly loadError = signal('');
  protected readonly generalError = signal('');
  private readonly apiError = signal<ApiError | null>(null);

  /** Os laboratórios de informática ativos da IES do usuário (RN025, RN030). */
  protected readonly labOptions = signal<LabOption[]>([]);
  /** Na edição: a solicitação que já saiu de Pendente não é mais editável (RN022). */
  protected readonly lockedStatus = signal('');

  protected readonly form = this.formBuilder.nonNullable.group({
    computerLabId: ['', [Validators.required]],
    items: this.formBuilder.array([this.newItem()]),
  });

  protected readonly canRemoveItem = signal(false);
  protected readonly itemsErrors = computed(() => getFieldErrors(this.apiError(), 'items'));

  ngOnInit(): void {
    forkJoin({
      spaces: this.softwareRequests.spaces(),
      request: this.id ? this.softwareRequests.get(this.id) : of(null),
    })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: ({ spaces, request }) => {
          const labs = spaces
            .filter((space) => space.computerLab)
            .map((space) => ({ id: space.id, label: `${space.acronym} · ${space.name}` }));

          if (request) {
            this.fill(request, labs);
          }

          this.labOptions.set(labs);
        },
        error: (error: HttpErrorResponse) =>
          this.loadError.set(
            generalMessage(error, [], 'Não foi possível carregar o formulário. Tente novamente.'),
          ),
      });
  }

  protected labErrors(): string[] {
    return fieldMessages(this.form.controls.computerLabId, this.apiError(), 'computerLabId', {
      required: 'Escolha o laboratório.',
    });
  }

  protected itemErrors(index: number, field: ItemField): string[] {
    return fieldMessages(
      this.form.controls.items.at(index).controls[field],
      this.apiError(),
      `items[${index}].${field}`,
      ITEM_MESSAGES[field],
    );
  }

  protected addItem(): void {
    this.form.controls.items.push(this.newItem());
    this.canRemoveItem.set(true);
  }

  protected removeItem(index: number): void {
    this.form.controls.items.removeAt(index);
    this.canRemoveItem.set(this.form.controls.items.length > 1);
    // Os erros do back-end são por posição: sem o item, deixam de apontar para o campo certo.
    this.apiError.set(null);
  }

  protected submit(): void {
    this.generalError.set('');
    this.apiError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const data = {
      computerLabId: value.computerLabId,
      items: value.items.map((item) => ({
        softwareName: item.softwareName.trim(),
        downloadUrl: item.downloadUrl.trim(),
        licenseType: item.licenseType as LicenseType,
        purpose: item.purpose.trim(),
      })),
    };
    const request = this.id
      ? this.softwareRequests.update(this.id, data)
      : this.softwareRequests.create(data);

    this.isSubmitting.set(true);

    request.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: (saved) => void this.router.navigate(['/requests/software', saved.id]),
      error: (error: HttpErrorResponse) => {
        this.apiError.set(readApiError(error));
        // Erro de item sem a posição (regra da entidade) não tem campo na tela: vai para o topo.
        this.generalError.set(
          generalMessage(
            error,
            this.placedFields(data.items.length),
            'Não foi possível salvar a solicitação. Tente novamente.',
          ),
        );
      },
    });
  }

  private newItem(item?: SoftwareItemData) {
    return this.formBuilder.nonNullable.group({
      softwareName: [item?.softwareName ?? '', [Validators.required]],
      downloadUrl: [item?.downloadUrl ?? '', [Validators.required]],
      licenseType: [(item?.licenseType ?? '') as LicenseType | '', [Validators.required]],
      purpose: [item?.purpose ?? '', [Validators.required]],
    });
  }

  private fill(request: SoftwareRequest, labs: LabOption[]): void {
    if (request.status !== 'PENDING') {
      this.lockedStatus.set(request.statusLabel);
      return;
    }

    // O laboratório que foi inativado sai da consulta; o back-end é quem o recusa ao salvar.
    if (!labs.some((lab) => lab.id === request.computerLabId)) {
      labs.unshift({ id: request.computerLabId, label: 'Laboratório indisponível' });
    }

    this.form.controls.computerLabId.setValue(request.computerLabId);
    this.form.controls.items.clear();
    request.items.forEach((item) => this.form.controls.items.push(this.newItem(item)));
    this.canRemoveItem.set(request.items.length > 1);
  }

  private placedFields(itemCount: number): string[] {
    const fields = ['computerLabId', 'items'];

    for (let index = 0; index < itemCount; index++) {
      ITEM_FIELDS.forEach((field) => fields.push(`items[${index}].${field}`));
    }

    return fields;
  }
}
