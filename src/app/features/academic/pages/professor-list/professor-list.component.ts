import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatPaginator } from '@angular/material/paginator';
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

import { Alert } from '../../../../shared/components/alert/alert.component';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge.component';
import { PhonePtBrPipe } from '../../../../shared/pipes/phone-pt-br.pipe';
import { PagedSearch } from '../../../../shared/lists/paged-search';
import { PAGE_SIZE_OPTIONS } from '../../../../shared/models/page';
import {
  REGISTRATION_STATUS_OPTIONS,
  RegistrationStatus,
  registrationStatusLabel,
} from '../../../../shared/models/registration-status';
import { AcademicCenter, Professor, ProfessorFilters } from '../../models/academic';
import { AcademicCenters } from '../../services/academic-centers.service';
import { Professors } from '../../services/professors.service';

/** Quantos CAs o filtro oferece; é o tamanho máximo de página do back-end. */
const CENTER_OPTIONS_LIMIT = 100;

/** Consulta de docentes com filtros por nome, matrícula, CA e situação (RF020). */
@Component({
  selector: 'app-professor-list',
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
    MatPaginator,
    MatProgressBar,
    MatRow,
    MatRowDef,
    MatSelect,
    MatTable,
    PageHeader,
    PhonePtBrPipe,
    ReactiveFormsModule,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './professor-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfessorList implements OnInit {
  private readonly professors = inject(Professors);
  private readonly centers = inject(AcademicCenters);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly columns = ['professor', 'center', 'contact', 'status', 'actions'];
  protected readonly statusOptions = REGISTRATION_STATUS_OPTIONS;
  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  protected readonly statusLabel = registrationStatusLabel;

  protected readonly filters = this.formBuilder.nonNullable.group({
    name: [''],
    registrationNumber: [''],
    centerId: [''],
    status: ['' as RegistrationStatus | ''],
  });

  /** CAs para o filtro. Se a carga falhar, o filtro fica só com "Todos". */
  protected readonly centerOptions = signal<AcademicCenter[]>([]);

  protected readonly list = new PagedSearch<Professor, ProfessorFilters>(
    (filters, page, size) => this.professors.search(filters, page, size),
    {},
    'Não foi possível carregar os docentes. Tente novamente.',
  );

  ngOnInit(): void {
    this.list.reload();

    this.centers.search({}, 0, CENTER_OPTIONS_LIMIT).subscribe({
      next: (page) => this.centerOptions.set(page.content),
      error: () => this.centerOptions.set([]),
    });
  }

  protected search(): void {
    const { name, registrationNumber, centerId, status } = this.filters.getRawValue();

    this.list.search({
      name: name.trim(),
      registrationNumber: registrationNumber.trim(),
      centerId,
      status,
    });
  }

  protected clear(): void {
    this.filters.reset();
    this.search();
  }
}
