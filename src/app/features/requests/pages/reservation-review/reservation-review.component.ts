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
import { MatPaginator } from '@angular/material/paginator';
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
import { finalize } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { Prompt } from '../../../../shared/components/prompt-dialog/prompt.service';
import { generalMessage } from '../../../../shared/forms/field-messages';
import { PagedSearch } from '../../../../shared/lists/paged-search';
import { PAGE_SIZE_OPTIONS } from '../../../../shared/models/page';
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { TimePtBrPipe } from '../../../../shared/pipes/time-pt-br.pipe';
import { Space } from '../../../spaces/models/space';
import { Spaces } from '../../../spaces/services/spaces.service';
import { Reservation } from '../../models/reservation';
import { RequestReviews } from '../../services/request-reviews.service';

const CONFLICT = 409;

/** Reservas pendentes dos espaços do CA do colaborador, para aprovar ou reprovar (RF030 a RF032). */
@Component({
  selector: 'app-reservation-review',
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
    MatPaginator,
    MatProgressBar,
    MatRow,
    MatRowDef,
    MatTable,
    PageHeader,
    TimePtBrPipe,
  ],
  templateUrl: './reservation-review.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationReview implements OnInit {
  private readonly reviews = inject(RequestReviews);
  private readonly spacesApi = inject(Spaces);
  private readonly confirmation = inject(Confirmation);
  private readonly prompt = inject(Prompt);

  protected readonly columns = ['requester', 'space', 'period', 'requestDate', 'actions'];
  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  protected readonly actingId = signal('');
  protected readonly error = signal('');
  protected readonly notice = signal('');
  private readonly spaces = signal<Space[]>([]);

  protected readonly list = new PagedSearch<Reservation, object>(
    (_filters, page, size) => this.reviews.pendingReservations(page, size),
    {},
    'Não foi possível carregar as reservas pendentes. Tente novamente.',
  );

  protected readonly rows = computed(() => {
    const spaces = new Map(this.spaces().map((space) => [space.id, space]));
    return this.list
      .page()
      .content.map((request) => ({ request, space: spaces.get(request.spaceId) }));
  });

  ngOnInit(): void {
    this.list.reload();
    // A solicitação só traz o id do espaço; os espaços do CA dão a sigla e o nome.
    this.spacesApi.list().subscribe({
      next: (spaces) => this.spaces.set(spaces),
      error: () => this.spaces.set([]),
    });
  }

  protected approve(request: Reservation): void {
    this.confirmation
      .confirm({
        title: 'Aprovar a reserva?',
        message: `O espaço ficará reservado para ${request.requesterName} no período solicitado.`,
        confirmLabel: 'Aprovar',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.sendApproval(request);
        }
      });
  }

  protected reject(request: Reservation): void {
    this.clearMessages();
    this.prompt
      .ask<Reservation>({
        title: 'Reprovar a reserva?',
        message: `A justificativa aparece para ${request.requesterName} na lista de solicitações.`,
        label: 'Justificativa',
        field: 'justification',
        confirmLabel: 'Reprovar',
        requiredMessage: 'Informe a justificativa da reprovação.',
        maxLength: 500,
        multiline: true,
        tone: 'danger',
        submit: (justification) => this.reviews.rejectReservation(request.id, justification),
      })
      .subscribe((saved) => {
        if (saved) {
          this.notice.set('Reserva reprovada.');
          this.list.reloadAfterRemoval();
        }
      });
  }

  private sendApproval(request: Reservation): void {
    this.clearMessages();
    this.actingId.set(request.id);

    this.reviews
      .approveReservation(request.id)
      .pipe(finalize(() => this.actingId.set('')))
      .subscribe({
        next: () => {
          this.notice.set('Reserva aprovada.');
          this.list.reloadAfterRemoval();
        },
        error: (error: HttpErrorResponse) => {
          const message = generalMessage(
            error,
            [],
            'Não foi possível aprovar a reserva. Tente novamente.',
          );

          if (error.status === CONFLICT) {
            // Conflito de horário (RN019): a solicitação continua Pendente e na lista.
            this.error.set(
              `${message} A solicitação continua pendente; você pode reprová-la informando o motivo.`,
            );
            return;
          }

          // Outra recusa costuma ser a solicitação ter mudado (cancelada, já analisada): a lista
          // é lida de novo. O erro é posto depois porque recarregar limpa só o erro da lista.
          this.list.reload();
          this.error.set(message);
        },
      });
  }

  private clearMessages(): void {
    this.error.set('');
    this.notice.set('');
  }
}
