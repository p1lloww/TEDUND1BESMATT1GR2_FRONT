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
import { PagedSearch } from '../../../../shared/lists/paged-search';
import { PAGE_SIZE_OPTIONS } from '../../../../shared/models/page';
import {
  REGISTRATION_STATUS_OPTIONS,
  RegistrationStatus,
  registrationStatusLabel,
} from '../../../../shared/models/registration-status';
import { PhonePtBrPipe } from '../../../../shared/pipes/phone-pt-br.pipe';
import { AcademicCenter, AcademicCenterFilters, InstitutionSummary } from '../../models/academic';
import { AcademicCenters } from '../../services/academic-centers.service';
import { Institutions } from '../../services/institutions.service';

/** Quantas IES o filtro oferece; é o tamanho máximo de página do back-end. */
const INSTITUTION_OPTIONS_LIMIT = 100;

/** Consulta de CA com filtros por nome, IES e situação (RF020). */
@Component({
  selector: 'app-center-list',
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
  templateUrl: './center-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CenterList implements OnInit {
  private readonly centers = inject(AcademicCenters);
  private readonly institutions = inject(Institutions);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly columns = ['center', 'coordinator', 'contact', 'status', 'actions'];
  protected readonly statusOptions = REGISTRATION_STATUS_OPTIONS;
  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  protected readonly statusLabel = registrationStatusLabel;

  protected readonly filters = this.formBuilder.nonNullable.group({
    name: [''],
    institutionId: [''],
    status: ['' as RegistrationStatus | ''],
  });

  /** IES para o filtro. Se a carga falhar, o filtro fica só com "Todas". */
  protected readonly institutionOptions = signal<InstitutionSummary[]>([]);

  protected readonly list = new PagedSearch<AcademicCenter, AcademicCenterFilters>(
    (filters, page, size) => this.centers.search(filters, page, size),
    {},
    'Não foi possível carregar os centros acadêmicos. Tente novamente.',
  );

  ngOnInit(): void {
    this.list.reload();

    this.institutions.search({}, 0, INSTITUTION_OPTIONS_LIMIT).subscribe({
      next: (page) => this.institutionOptions.set(page.content),
      error: () => this.institutionOptions.set([]),
    });
  }

  protected search(): void {
    const { name, institutionId, status } = this.filters.getRawValue();

    this.list.search({ name: name.trim(), institutionId, status });
  }

  protected clear(): void {
    this.filters.reset();
    this.search();
  }
}
