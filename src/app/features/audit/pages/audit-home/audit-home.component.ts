import { DatePipe, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  MatAutocomplete,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from '@angular/material/autocomplete';
import { MatButton } from '@angular/material/button';
import { MatOption } from '@angular/material/core';
import {
  MatDatepicker,
  MatDatepickerInput,
  MatDatepickerToggle,
} from '@angular/material/datepicker';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatPaginator } from '@angular/material/paginator';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatSelect } from '@angular/material/select';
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
import { catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import { PagedSearch } from '../../../../shared/lists/paged-search';
import { PAGE_SIZE_OPTIONS } from '../../../../shared/models/page';
import {
  AuditLog,
  AuditLogFilters,
  AuditUserOption,
  entityLabel,
  OPERATION_OPTIONS,
  operationLabel,
  OperationType,
  valueChanges,
} from '../../models/audit';
import { AuditLogs } from '../../services/audit-logs.service';

/** A busca de usuários começa a partir deste tanto de letras. */
const MIN_SEARCH_LENGTH = 2;
const SEARCH_DELAY_MS = 300;
const DATE_ERROR = 'Informe a data como dd/mm/aaaa.';

/** Logs de auditoria com filtros por período, usuário, operação e entidade (RF022). */
@Component({
  selector: 'app-audit-home',
  imports: [
    Alert,
    DatePipe,
    FieldErrors,
    MatAutocomplete,
    MatAutocompleteTrigger,
    MatButton,
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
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
    MatPaginator,
    MatProgressBar,
    MatRow,
    MatRowDef,
    MatSelect,
    MatSuffix,
    MatTable,
    PageHeader,
    ReactiveFormsModule,
  ],
  styleUrl: './audit-home.component.scss',
  templateUrl: './audit-home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditHome implements OnInit {
  private readonly auditLogs = inject(AuditLogs);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly columns = ['occurredAt', 'user', 'operation', 'entity', 'actions'];
  protected readonly detailColumns = ['detail'];
  protected readonly operationOptions = OPERATION_OPTIONS;
  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  protected readonly operationLabel = operationLabel;
  protected readonly entityLabel = entityLabel;
  protected readonly valueChanges = valueChanges;

  protected readonly filters = this.formBuilder.group({
    from: [null as Date | null],
    to: [null as Date | null],
    operationType: ['' as OperationType | ''],
    entityType: [''],
  });

  /** Texto digitado na busca do usuário; vira o nome dele quando um é escolhido. */
  protected readonly userSearch = new FormControl('', { nonNullable: true });
  protected readonly userOptions = signal<AuditUserOption[]>([]);
  protected readonly selectedUser = signal<AuditUserOption | null>(null);
  protected readonly userErrors = signal<string[]>([]);

  protected readonly entityTypes = signal<string[]>([]);
  protected readonly logins = signal<ReadonlyMap<string, string>>(new Map());
  /** Registro com os valores abertos; um de cada vez. */
  protected readonly expandedId = signal<string | null>(null);

  protected readonly list = new PagedSearch<AuditLog, AuditLogFilters>(
    (filters, page, size) => this.auditLogs.search(filters, page, size),
    {},
    'Não foi possível carregar os logs. Tente novamente.',
  );

  constructor() {
    this.userSearch.valueChanges
      .pipe(
        debounceTime(SEARCH_DELAY_MS),
        distinctUntilChanged(),
        switchMap((text) => {
          const name = text.trim();

          if (name.length < MIN_SEARCH_LENGTH || name === this.selectedUser()?.fullName) {
            return of<AuditUserOption[]>([]);
          }

          return this.auditLogs.searchUsers(name).pipe(catchError(() => of([])));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((options) => this.userOptions.set(options));

    // O log traz só o id da conta: a cada página, busca o login das contas que apareceram.
    toObservable(this.list.page)
      .pipe(
        switchMap((page) =>
          this.auditLogs.loginsOf(
            page.content.map((log) => log.actorAccountId).filter((id): id is string => id !== null),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((logins) => this.logins.set(new Map(logins)));
  }

  ngOnInit(): void {
    this.list.reload();

    this.auditLogs.entityTypes().subscribe({
      next: (types) => this.entityTypes.set(types),
      error: () => this.entityTypes.set([]),
    });
  }

  protected dateErrors(field: 'from' | 'to'): string[] {
    return this.filters.controls[field].hasError('matDatepickerParse') ? [DATE_ERROR] : [];
  }

  protected selectUser(event: MatAutocompleteSelectedEvent): void {
    const user = event.option.value as AuditUserOption;

    this.selectedUser.set(user);
    this.userSearch.setValue(user.fullName);
    this.userErrors.set([]);
  }

  /** Mexer no texto depois da escolha desfaz a escolha. */
  protected userEdited(): void {
    if (this.userSearch.value !== this.selectedUser()?.fullName) {
      this.selectedUser.set(null);
    }
  }

  protected search(): void {
    const typedUser = this.userSearch.value.trim();
    const user = this.selectedUser();

    // Um nome digitado sem escolha não filtra nada: avisar é melhor que ignorar em silêncio.
    this.userErrors.set(
      typedUser && !user ? ['Escolha um usuário da lista ou limpe o campo.'] : [],
    );

    if (this.filters.invalid || this.userErrors().length > 0) {
      return;
    }

    const { from, to, operationType, entityType } = this.filters.getRawValue();

    this.expandedId.set(null);
    this.list.search({
      from: toIsoDate(from),
      to: toIsoDate(to),
      accountId: user?.accountId,
      operationType: operationType ?? '',
      entityType: entityType ?? '',
    });
  }

  protected clear(): void {
    this.filters.reset({ from: null, to: null, operationType: '', entityType: '' });
    this.userSearch.setValue('');
    this.selectedUser.set(null);
    this.search();
  }

  protected userOf(log: AuditLog): string {
    return log.actorAccountId ? (this.logins().get(log.actorAccountId) ?? log.actorAccountId) : '';
  }

  protected hasValues(log: AuditLog): boolean {
    return Object.keys(log.previousValues).length + Object.keys(log.newValues).length > 0;
  }

  protected toggle(log: AuditLog): void {
    this.expandedId.update((current) => (current === log.id ? null : log.id));
  }
}

function toIsoDate(date: Date | null): string {
  return date ? formatDate(date, 'yyyy-MM-dd', 'en-US') : '';
}
