import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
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
import { InstitutionFilters, InstitutionSummary } from '../../models/academic';
import { Institutions } from '../../services/institutions.service';

/** Consulta de IES com filtros por nome, sigla e situação (RF020). */
@Component({
  selector: 'app-institution-list',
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
  templateUrl: './institution-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstitutionList implements OnInit {
  private readonly institutions = inject(Institutions);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly columns = ['institution', 'rector', 'contact', 'status', 'actions'];
  protected readonly statusOptions = REGISTRATION_STATUS_OPTIONS;
  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  protected readonly statusLabel = registrationStatusLabel;

  protected readonly filters = this.formBuilder.nonNullable.group({
    name: [''],
    acronym: [''],
    status: ['' as RegistrationStatus | ''],
  });

  protected readonly list = new PagedSearch<InstitutionSummary, InstitutionFilters>(
    (filters, page, size) => this.institutions.search(filters, page, size),
    {},
    'Não foi possível carregar as IES. Tente novamente.',
  );

  ngOnInit(): void {
    this.list.reload();
  }

  protected search(): void {
    const { name, acronym, status } = this.filters.getRawValue();

    this.list.search({ name: name.trim(), acronym: acronym.trim(), status });
  }

  protected clear(): void {
    this.filters.reset();
    this.search();
  }
}
