import { DatePipe, formatDate } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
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
  MatRow,
  MatRowDef,
  MatTable,
} from '@angular/material/table';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, Observable } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge.component';
import { saveFile } from '../../../../shared/files/save-file';
import { generalMessage } from '../../../../shared/forms/field-messages';
import { registrationStatusLabel } from '../../../../shared/models/registration-status';
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { PhonePtBrPipe } from '../../../../shared/pipes/phone-pt-br.pipe';
import {
  AcademicReportKind,
  AcademicStructureReport,
  ProfessorsReport,
  ReportIssuer,
} from '../../models/academic-report';
import { AcademicReports } from '../../services/academic-reports.service';

interface KindTexts {
  title: string;
  description: string;
  /** Começo do nome do arquivo, igual ao que o back-end dá ao PDF. */
  filePrefix: string;
}

const KIND_TEXTS: Readonly<Record<AcademicReportKind, KindTexts>> = {
  structure: {
    title: 'Relatório da estrutura acadêmica',
    description:
      'Todas as IES, com seus centros acadêmicos e os cursos de cada centro. Mostra quem ocupa cada cargo hoje.',
    filePrefix: 'relatorio-estrutura-academica',
  },
  professors: {
    title: 'Relatório do cadastro docente',
    description: 'Todos os docentes cadastrados, cada um no centro acadêmico a que está vinculado.',
    filePrefix: 'relatorio-cadastro-docente',
  },
};

/**
 * Relatório do administrador em tela e em PDF (RF023, RF024, RNF006). Qual dos dois vem da rota;
 * o conteúdo, quem emitiu e a data e hora são do back-end (RN010, D41).
 */
@Component({
  selector: 'app-academic-report',
  imports: [
    Alert,
    DatePipe,
    DatePtBrPipe,
    MatButton,
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatProgressBar,
    MatRow,
    MatRowDef,
    MatTable,
    PageHeader,
    PhonePtBrPipe,
    RouterLink,
    StatusBadge,
  ],
  styleUrl: './academic-report.component.scss',
  templateUrl: './academic-report.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcademicReportPage implements OnInit {
  private readonly reports = inject(AcademicReports);

  protected readonly kind = inject(ActivatedRoute).snapshot.data['report'] as AcademicReportKind;
  protected readonly texts = KIND_TEXTS[this.kind];
  protected readonly courseColumns = ['course', 'shifts', 'coordinator', 'registeredAt', 'status'];
  protected readonly professorColumns = [
    'professor',
    'registrationNumber',
    'contact',
    'registeredAt',
    'status',
  ];
  protected readonly statusLabel = registrationStatusLabel;

  protected readonly structure = signal<AcademicStructureReport | null>(null);
  protected readonly professors = signal<ProfessorsReport | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isDownloading = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  /** O relatório que está na tela, de qualquer um dos dois tipos. */
  protected issued(): { issuedBy: ReportIssuer; issuedAt: string } | null {
    return this.structure() ?? this.professors();
  }

  /** Cada carga é uma emissão nova, com outra data e hora (RN010). */
  protected load(): void {
    if (this.isLoading()) {
      return;
    }

    if (this.kind === 'structure') {
      this.request(this.reports.structure(), (report) => this.structure.set(report));
    } else {
      this.request(this.reports.professors(), (report) => this.professors.set(report));
    }
  }

  protected download(): void {
    if (!this.issued() || this.isDownloading()) {
      return;
    }

    this.isDownloading.set(true);
    this.error.set('');

    this.reports
      .pdf(this.kind)
      .pipe(finalize(() => this.isDownloading.set(false)))
      .subscribe({
        next: (file) =>
          saveFile(
            file,
            `${this.texts.filePrefix}-${formatDate(new Date(), 'yyyy-MM-dd', 'en-US')}.pdf`,
          ),
        error: (error: HttpErrorResponse) =>
          this.error.set(
            generalMessage(error, [], 'Não foi possível baixar o PDF. Tente novamente.'),
          ),
      });
  }

  private request<T>(report: Observable<T>, show: (report: T) => void): void {
    this.isLoading.set(true);
    this.error.set('');

    report.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: show,
      error: (error: HttpErrorResponse) => {
        // O relatório anterior sai da tela: a emissão pedida agora não veio.
        this.structure.set(null);
        this.professors.set(null);
        this.error.set(
          generalMessage(error, [], 'Não foi possível emitir o relatório. Tente novamente.'),
        );
      },
    });
  }
}
