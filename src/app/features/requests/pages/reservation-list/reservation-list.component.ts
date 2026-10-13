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
import { finalize, Observable } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge.component';
import { generalMessage } from '../../../../shared/forms/field-messages';
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { TimePtBrPipe } from '../../../../shared/pipes/time-pt-br.pipe';
import { MyReservation, Reservation, ReservationSpace } from '../../models/reservation';
import { Reservations } from '../../services/reservations.service';

/** Reservas do usuário, com edição, cancelamento e confirmação de liberação (RF039 a RF043). */
@Component({
  selector: 'app-reservation-list',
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
    TimePtBrPipe,
  ],
  templateUrl: './reservation-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationList implements OnInit {
  private readonly reservations = inject(Reservations);
  private readonly confirmation = inject(Confirmation);

  protected readonly columns = [
    'space',
    'period',
    'requestDate',
    'status',
    'justification',
    'actions',
  ];
  protected readonly isLoading = signal(true);
  protected readonly actingId = signal('');
  protected readonly error = signal('');
  protected readonly notice = signal('');
  private readonly requests = signal<MyReservation[]>([]);
  private readonly spaces = signal<ReservationSpace[]>([]);

  protected readonly rows = computed(() => {
    const spaces = new Map(this.spaces().map((space) => [space.id, space]));
    return this.requests().map((request) => ({ request, space: spaces.get(request.spaceId) }));
  });

  ngOnInit(): void {
    this.load();
    this.reservations.spaces().subscribe({
      next: (spaces) => this.spaces.set(spaces),
      error: () => this.spaces.set([]),
    });
  }

  protected cancel(request: MyReservation): void {
    this.confirmation
      .confirm({
        title: 'Cancelar a reserva?',
        message:
          'A solicitação deixa de ser analisada e não pode ser reaberta. Para reservar novamente, faça uma nova solicitação.',
        confirmLabel: 'Cancelar reserva',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.runAction(request.id, this.reservations.cancel(request.id), 'Reserva cancelada.');
        }
      });
  }

  protected release(request: MyReservation): void {
    this.confirmation
      .confirm({
        title: 'Confirmar a liberação?',
        message:
          'A reserva será finalizada e o período voltará a ficar disponível para outras pessoas.',
        confirmLabel: 'Confirmar liberação',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.runAction(
            request.id,
            this.reservations.confirmRelease(request.id),
            'Liberação confirmada. A reserva foi finalizada.',
          );
        }
      });
  }

  private load(): void {
    this.isLoading.set(true);
    this.reservations
      .mine()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (requests) => this.requests.set(requests),
        error: (error: HttpErrorResponse) =>
          this.error.set(
            generalMessage(error, [], 'Não foi possível carregar as reservas. Tente novamente.'),
          ),
      });
  }

  private runAction(id: string, action: Observable<Reservation>, successMessage: string): void {
    this.error.set('');
    this.notice.set('');
    this.actingId.set(id);

    action.pipe(finalize(() => this.actingId.set(''))).subscribe({
      next: (saved) => {
        this.requests.update((requests) =>
          requests.map((request) =>
            request.id === id
              ? { ...request, status: saved.status, statusLabel: saved.statusLabel }
              : request,
          ),
        );
        this.notice.set(successMessage);
      },
      error: (error: HttpErrorResponse) =>
        this.error.set(
          generalMessage(error, [], 'Não foi possível concluir a ação. Tente novamente.'),
        ),
    });
  }
}
