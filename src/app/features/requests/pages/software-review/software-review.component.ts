import { HttpErrorResponse } from '@angular/common/http';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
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
import { finalize, Observable } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { Prompt } from '../../../../shared/components/prompt-dialog/prompt.service';
import { generalMessage } from '../../../../shared/forms/field-messages';
import { PagedSearch } from '../../../../shared/lists/paged-search';
import { PAGE_SIZE_OPTIONS } from '../../../../shared/models/page';
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { licenseTypeLabel, Space } from '../../../spaces/models/space';
import { Spaces } from '../../../spaces/services/spaces.service';
import { SoftwareRequest } from '../../models/software-request';
import { RequestReviews } from '../../services/request-reviews.service';

/**
 * Solicitações de software dos laboratórios do CA do colaborador: as pendentes, para aprovar ou
 * reprovar, e as aprovadas, para registrar a conclusão da instalação (RF033 a RF036).
 */
@Component({
  selector: 'app-software-review',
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
    NgTemplateOutlet,
    PageHeader,
  ],
  templateUrl: './software-review.component.html',
  styleUrl: './software-review.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SoftwareReview implements OnInit {
  private readonly reviews = inject(RequestReviews);
  private readonly spacesApi = inject(Spaces);
  private readonly confirmation = inject(Confirmation);
  private readonly prompt = inject(Prompt);

  protected readonly columns = ['requester', 'lab', 'requestDate', 'items', 'actions'];
  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  protected readonly licenseLabel = licenseTypeLabel;
  protected readonly actingId = signal('');
  protected readonly error = signal('');
  protected readonly notice = signal('');
  private readonly spaces = signal<ReadonlyMap<string, Space>>(new Map());

  protected readonly pending = new PagedSearch<SoftwareRequest, object>(
    (_filters, page, size) => this.reviews.pendingSoftware(page, size),
    {},
    'Não foi possível carregar as solicitações pendentes. Tente novamente.',
  );

  /** Aprovadas que aguardam o registro da instalação (RF036). */
  protected readonly approved = new PagedSearch<SoftwareRequest, object>(
    (_filters, page, size) => this.reviews.approvedSoftware(page, size),
    {},
    'Não foi possível carregar as solicitações que aguardam instalação. Tente novamente.',
  );

  ngOnInit(): void {
    this.pending.reload();
    this.approved.reload();
    // A solicitação só traz o id do laboratório; os espaços do CA dão a sigla e o nome.
    this.spacesApi.list().subscribe({
      next: (spaces) => this.spaces.set(new Map(spaces.map((space) => [space.id, space]))),
      error: () => this.spaces.set(new Map()),
    });
  }

  protected labOf(request: SoftwareRequest): Space | undefined {
    return this.spaces().get(request.computerLabId);
  }

  protected approve(request: SoftwareRequest): void {
    this.confirmation
      .confirm({
        title: 'Aprovar a solicitação?',
        message:
          'Ela segue para a instalação. Quando os softwares estiverem instalados, registre a conclusão nesta tela.',
        confirmLabel: 'Aprovar',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.run(
            {
              id: request.id,
              call: this.reviews.approveSoftware(request.id),
              failure: 'Não foi possível aprovar a solicitação. Tente novamente.',
            },
            () => {
              this.notice.set('Solicitação aprovada. Ela agora aguarda a instalação.');
              this.pending.reloadAfterRemoval();
              this.approved.reload();
            },
          );
        }
      });
  }

  protected reject(request: SoftwareRequest): void {
    this.clearMessages();
    this.prompt
      .ask<SoftwareRequest>({
        title: 'Reprovar a solicitação?',
        message: `A justificativa aparece para ${request.requesterName} na lista de solicitações.`,
        label: 'Justificativa',
        field: 'justification',
        confirmLabel: 'Reprovar',
        requiredMessage: 'Informe a justificativa da reprovação.',
        maxLength: 500,
        multiline: true,
        tone: 'danger',
        submit: (justification) => this.reviews.rejectSoftware(request.id, justification),
      })
      .subscribe((saved) => {
        if (saved) {
          this.notice.set('Solicitação reprovada.');
          this.pending.reloadAfterRemoval();
        }
      });
  }

  protected install(request: SoftwareRequest): void {
    this.confirmation
      .confirm({
        title: 'Concluir a instalação?',
        message:
          'Os softwares da solicitação serão incluídos na lista de softwares instalados do laboratório.',
        confirmLabel: 'Concluir instalação',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.run(
            {
              id: request.id,
              call: this.reviews.install(request.id),
              failure: 'Não foi possível concluir a instalação. Tente novamente.',
            },
            () => {
              this.notice.set(
                'Instalação concluída. Os softwares foram incluídos no inventário do laboratório.',
              );
              this.approved.reloadAfterRemoval();
            },
          );
        }
      });
  }

  /** Numa recusa as duas listas são lidas de novo: a solicitação pode ter mudado de status. */
  private run(
    action: { id: string; call: Observable<SoftwareRequest>; failure: string },
    onSuccess: () => void,
  ): void {
    this.clearMessages();
    this.actingId.set(action.id);

    action.call.pipe(finalize(() => this.actingId.set(''))).subscribe({
      next: onSuccess,
      error: (error: HttpErrorResponse) => {
        this.pending.reload();
        this.approved.reload();
        this.error.set(generalMessage(error, [], action.failure));
      },
    });
  }

  private clearMessages(): void {
    this.error.set('');
    this.notice.set('');
  }
}
