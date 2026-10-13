import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatProgressBar } from '@angular/material/progress-bar';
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
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { CatalogSpace, MyRequest } from '../../models/software-request';
import { SoftwareRequests } from '../../services/software-requests.service';

/** As solicitações de software do usuário, com status e justificativa (RF042, RF044 a RF046). */
@Component({
  selector: 'app-software-request-list',
  imports: [
    Alert,
    DatePtBrPipe,
    MatButton,
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatNoDataRow,
    MatProgressBar,
    MatRow,
    MatRowDef,
    MatTable,
    PageHeader,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './software-request-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SoftwareRequestList implements OnInit {
  private readonly softwareRequests = inject(SoftwareRequests);

  protected readonly columns = ['lab', 'requestDate', 'status', 'justification', 'actions'];

  protected readonly isLoading = signal(true);
  protected readonly error = signal('');
  private readonly requests = signal<MyRequest[]>([]);
  private readonly spaces = signal<CatalogSpace[]>([]);

  /** Cada solicitação com o seu laboratório; ele falta quando já não está ativo. */
  protected readonly rows = computed(() => {
    const spaces = new Map(this.spaces().map((space) => [space.id, space]));

    return this.requests().map((request) => ({ request, lab: spaces.get(request.spaceId) }));
  });

  ngOnInit(): void {
    this.softwareRequests
      .mine()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (requests) => this.requests.set(requests),
        error: (error: HttpErrorResponse) =>
          this.error.set(
            generalMessage(
              error,
              [],
              'Não foi possível carregar as solicitações. Tente novamente.',
            ),
          ),
      });

    // Só dá nome ao laboratório: se a consulta falhar, a lista continua útil sem ele.
    this.softwareRequests.spaces().subscribe({
      next: (spaces) => this.spaces.set(spaces),
      error: () => this.spaces.set([]),
    });
  }
}
