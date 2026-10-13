import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatOption, MatSelect } from '@angular/material/select';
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
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge.component';
import { generalMessage } from '../../../../shared/forms/field-messages';
import {
  Space,
  SPACE_STATUS_OPTIONS,
  SPACE_TYPE_OPTIONS,
  SpaceStatus,
  spaceStatusLabel,
  SpaceType,
  spaceTypeLabel,
} from '../../models/space';
import { Spaces } from '../../services/spaces.service';

interface SpaceFilters {
  text: string;
  type: SpaceType | '';
  status: SpaceStatus | '';
}

const NO_FILTERS: SpaceFilters = { text: '', type: '', status: '' };

/** Espaços do CA do colaborador, com filtro por texto, tipo e situação (RF025, RN015). */
@Component({
  selector: 'app-space-list',
  imports: [
    Alert,
    MatButton,
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatFormField,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatInput,
    MatLabel,
    MatNoDataRow,
    MatOption,
    MatProgressBar,
    MatRow,
    MatRowDef,
    MatSelect,
    MatTable,
    PageHeader,
    ReactiveFormsModule,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './space-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpaceList implements OnInit {
  private readonly spaces = inject(Spaces);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly columns = ['space', 'type', 'capacity', 'location', 'status', 'actions'];
  protected readonly typeOptions = SPACE_TYPE_OPTIONS;
  protected readonly statusOptions = SPACE_STATUS_OPTIONS;
  protected readonly typeLabel = spaceTypeLabel;
  protected readonly statusLabel = spaceStatusLabel;

  protected readonly filters = this.formBuilder.nonNullable.group({
    text: [''],
    type: ['' as SpaceType | ''],
    status: ['' as SpaceStatus | ''],
  });

  protected readonly isLoading = signal(true);
  protected readonly error = signal('');
  private readonly all = signal<Space[]>([]);
  private readonly applied = signal<SpaceFilters>(NO_FILTERS);

  /** O back-end devolve todos os espaços do CA de uma vez; o filtro é só de exibição. */
  protected readonly visible = computed(() => {
    const { text, type, status } = this.applied();
    const wanted = text.trim().toLocaleLowerCase('pt-BR');

    return this.all().filter(
      (space) =>
        (!type || space.type === type) &&
        (!status || space.status === status) &&
        (!wanted ||
          space.acronym.toLocaleLowerCase('pt-BR').includes(wanted) ||
          space.name.toLocaleLowerCase('pt-BR').includes(wanted)),
    );
  });

  ngOnInit(): void {
    this.spaces
      .list()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (spaces) => this.all.set(spaces),
        error: (error: HttpErrorResponse) =>
          this.error.set(
            generalMessage(error, [], 'Não foi possível carregar os espaços. Tente novamente.'),
          ),
      });
  }

  protected search(): void {
    this.applied.set(this.filters.getRawValue());
  }

  protected clear(): void {
    this.filters.reset();
    this.search();
  }
}
