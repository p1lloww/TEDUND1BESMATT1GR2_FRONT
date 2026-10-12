import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  MatAutocomplete,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from '@angular/material/autocomplete';
import { MatButton } from '@angular/material/button';
import { MatOption } from '@angular/material/core';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatNoDataRow,
  MatRow,
  MatRowDef,
  MatTable,
} from '@angular/material/table';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, finalize, of, switchMap } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import { generalMessage, readApiError } from '../../../../shared/forms/field-messages';
import { getFieldErrors } from '../../../../shared/models/api-error';
import { registrationStatusLabel } from '../../../../shared/models/registration-status';
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { PhonePtBrPipe } from '../../../../shared/pipes/phone-pt-br.pipe';
import { AcademicCenter, ProfessorOption } from '../../models/academic';
import { AcademicCenters } from '../../services/academic-centers.service';

/** A busca de docentes começa a partir deste tanto de letras. */
const MIN_SEARCH_LENGTH = 2;
const SEARCH_DELAY_MS = 300;

/** Página de um CA: dados e coordenador (RF009 a RF011). */
@Component({
  selector: 'app-center-details',
  imports: [
    Alert,
    DatePtBrPipe,
    FieldErrors,
    MatAutocomplete,
    MatAutocompleteTrigger,
    MatButton,
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatError,
    MatFormField,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatHint,
    MatInput,
    MatLabel,
    MatNoDataRow,
    MatOption,
    MatRow,
    MatRowDef,
    MatTable,
    PageHeader,
    PhonePtBrPipe,
    ReactiveFormsModule,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './center-details.component.html',
  styleUrl: './center-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CenterDetailsPage implements OnInit {
  private readonly centers = inject(AcademicCenters);
  private readonly confirmation = inject(Confirmation);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly coordinatorColumns = ['professor', 'startedAt', 'endedAt'];
  protected readonly statusLabel = registrationStatusLabel;

  protected readonly center = signal<AcademicCenter | null>(null);
  protected readonly loadError = signal('');
  protected readonly actionError = signal('');
  protected readonly notice = signal('');

  /** Texto digitado na busca do docente; vira o nome do docente quando um é escolhido. */
  protected readonly professorSearch = new FormControl('', { nonNullable: true });
  protected readonly professorOptions = signal<ProfessorOption[]>([]);
  protected readonly selectedProfessor = signal<ProfessorOption | null>(null);
  protected readonly coordinatorErrors = signal<string[]>([]);
  protected readonly isAssigning = signal(false);

  constructor() {
    this.professorSearch.valueChanges
      .pipe(
        debounceTime(SEARCH_DELAY_MS),
        distinctUntilChanged(),
        switchMap((text) => {
          const name = text.trim();

          // Depois da escolha o campo mostra o nome do docente: não há o que buscar.
          if (name.length < MIN_SEARCH_LENGTH || name === this.selectedProfessor()?.fullName) {
            return of<ProfessorOption[]>([]);
          }

          return this.centers.searchProfessors(this.id, name).pipe(catchError(() => of([])));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((options) => this.professorOptions.set(options));
  }

  ngOnInit(): void {
    this.centers.get(this.id).subscribe({
      next: (center) => this.center.set(center),
      error: (error: HttpErrorResponse) =>
        this.loadError.set(
          generalMessage(error, [], 'Não foi possível carregar o CA. Tente novamente.'),
        ),
    });
  }

  protected deactivate(center: AcademicCenter): void {
    this.confirmation
      .confirm({
        title: `Inativar ${center.name}?`,
        message:
          'O CA deixa de aceitar novos cadastros vinculados a ele. O histórico continua disponível.',
        confirmLabel: 'Inativar CA',
      })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.actionError.set('');
        this.notice.set('');

        this.centers.deactivate(this.id).subscribe({
          next: (saved) => this.applySaved(saved, 'CA inativado.'),
          error: (error: HttpErrorResponse) =>
            this.actionError.set(
              generalMessage(error, [], 'Não foi possível inativar o CA. Tente novamente.'),
            ),
        });
      });
  }

  protected selectProfessor(event: MatAutocompleteSelectedEvent): void {
    const professor = event.option.value as ProfessorOption;

    this.selectedProfessor.set(professor);
    this.professorSearch.setValue(professor.fullName);
    this.coordinatorErrors.set([]);
  }

  /** Mexer no texto depois da escolha desfaz a escolha: o nome já não é o do docente escolhido. */
  protected searchEdited(): void {
    if (this.professorSearch.value !== this.selectedProfessor()?.fullName) {
      this.selectedProfessor.set(null);
    }
  }

  protected assignCoordinator(): void {
    const professor = this.selectedProfessor();
    this.actionError.set('');
    this.notice.set('');

    if (!professor) {
      this.coordinatorErrors.set(['Busque e escolha um docente da lista.']);
      return;
    }

    this.coordinatorErrors.set([]);
    this.isAssigning.set(true);

    this.centers
      .assignCoordinator(this.id, professor.id)
      .pipe(finalize(() => this.isAssigning.set(false)))
      .subscribe({
        next: (saved) => {
          this.selectedProfessor.set(null);
          this.professorSearch.setValue('');
          this.applySaved(saved, 'Coordenador definido.');
        },
        error: (error: HttpErrorResponse) => {
          const fieldErrors = getFieldErrors(readApiError(error), 'professorId');
          const general = generalMessage(
            error,
            ['professorId'],
            'Não foi possível definir o coordenador. Tente novamente.',
          );

          // A recusa por regra (docente inativo, de outro CA) é sobre o docente escolhido:
          // aparece junto ao campo, como os erros de validação.
          this.coordinatorErrors.set(fieldErrors.length > 0 ? fieldErrors : [general]);
        },
      });
  }

  private applySaved(center: AcademicCenter, notice: string): void {
    this.center.set(center);
    this.actionError.set('');
    this.notice.set(notice);
  }
}
