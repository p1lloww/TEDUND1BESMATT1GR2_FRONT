import { formatDate } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { provideSceaMaterial } from '../../../../core/material/material.providers';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { ReportAudience } from '../../models/request-report';
import {
  apiErrorBody,
  reportRequest,
  reportSpace,
  requestReport,
} from '../../testing/requests.fixtures';
import { RequestReportPage } from './request-report.component';

const FROM = '[formControlName="from"]';
const TO = '[formControlName="to"]';

function iso(date: Date): string {
  return formatDate(date, 'yyyy-MM-dd', 'en-US');
}

describe('RequestReportPage', () => {
  let http: HttpTestingController;
  let page: PageDriver<RequestReportPage>;

  async function render(audience: ReportAudience): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [RequestReportPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideSceaMaterial(),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { audience } } } },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(RequestReportPage));
    page.fixture.detectChanges();
  }

  function expectReport(audience: ReportAudience) {
    const path = audience === 'USER' ? 'user' : 'collaborator';

    return http.expectOne((candidate) => candidate.url === `/api/request-reports/${path}`);
  }

  function expectPdf(audience: ReportAudience) {
    const path = audience === 'USER' ? 'user' : 'collaborator';

    return http.expectOne((candidate) => candidate.url === `/api/request-reports/${path}.pdf`);
  }

  function sectionRows(headingId: string): string[] {
    const section = page.element.querySelector(`section[aria-labelledby="${headingId}"]`);

    return Array.from(section?.querySelectorAll('tr.mat-mdc-row') ?? []).map((row) =>
      (row.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  function headers(headingId: string): string[] {
    const section = page.element.querySelector(`section[aria-labelledby="${headingId}"]`);

    return Array.from(section?.querySelectorAll('th.mat-mdc-header-cell') ?? []).map(
      (header) => header.textContent?.trim() ?? '',
    );
  }

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  it('should open with the current month, up to today, already loaded', async () => {
    await render('COLLABORATOR');

    const today = new Date();
    const request = expectReport('COLLABORATOR');

    expect(request.request.params.get('from')).toBe(
      iso(new Date(today.getFullYear(), today.getMonth(), 1)),
    );
    expect(request.request.params.get('to')).toBe(iso(today));
    request.flush(requestReport());
    await page.settle();

    expect(page.text).toContain('Relatório do centro acadêmico');
    expect(page.text).toContain('01/10/2026 a 13/10/2026');
    expect(page.text).toContain('Carlos Lima');
    expect(page.text).toContain('Escola de Engenharias');
  });

  it('should show the collaborator every registered data of the spaces (RF037)', async () => {
    await render('COLLABORATOR');
    expectReport('COLLABORATOR').flush(
      requestReport({
        spaces: [
          reportSpace(),
          reportSpace({
            id: 'sala-1',
            acronym: 'S101',
            name: 'Sala 101',
            type: 'ROOM',
            description: null,
            status: 'INACTIVE',
            statusLabel: 'Inativo',
            inactivationReason: 'Em reforma.',
          }),
        ],
      }),
    );
    await page.settle();

    const rows = sectionRows('report-spaces');

    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('LAB3');
    expect(rows[0]).toContain('Laboratório de Informática 3');
    expect(rows[0]).toContain('Laboratório com 30 computadores.');
    expect(rows[0]).toContain('30');
    expect(rows[0]).toContain('Prédio B, 2º andar');
    expect(rows[0]).toContain('01/09/2026');
    expect(rows[0]).toContain('Ativo');
    expect(rows[1]).toContain('Sala');
    expect(rows[1]).toContain('Inativo');
    expect(rows[1]).toContain('Motivo: Em reforma.');
  });

  it('should show the collaborator the reviewed requests with requester, justification and reviewer', async () => {
    await render('COLLABORATOR');
    expectReport('COLLABORATOR').flush(
      requestReport({
        requests: [
          reportRequest(),
          reportRequest({
            id: 'sol-1',
            type: 'SOFTWARE',
            usageDate: null,
            startTime: null,
            endTime: null,
            status: 'REJECTED',
            statusLabel: 'Reprovada',
            justification: 'Licença indisponível.',
            softwareItems: [
              {
                softwareName: 'IntelliJ IDEA',
                downloadUrl: 'https://www.jetbrains.com/idea/download',
                licenseType: 'PROPRIETARY',
                purpose: 'Aulas de Java.',
              },
            ],
          }),
        ],
      }),
    );
    await page.settle();

    const rows = sectionRows('report-requests');

    expect(headers('report-requests')).toContain('Solicitante');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('Reserva');
    expect(rows[0]).toContain('LAB3');
    expect(rows[0]).toContain('Maria Souza');
    expect(rows[0]).toContain('05/10/2026');
    expect(rows[0]).toContain('20/10/2026');
    expect(rows[0]).toContain('08:00 às 10:00');
    expect(rows[0]).toContain('Aprovada');
    expect(rows[0]).toContain('Carlos Lima');
    expect(rows[1]).toContain('Software');
    expect(rows[1]).toContain('IntelliJ IDEA (Proprietário)');
    expect(rows[1]).toContain('Aulas de Java.');
    expect(rows[1]).toContain('Reprovada');
    expect(rows[1]).toContain('Licença indisponível.');
  });

  it('should show the user only the own requests, without spaces table and requester (RF047)', async () => {
    await render('USER');
    expectReport('USER').flush(
      requestReport({
        audience: 'USER',
        professorName: 'Maria Souza',
        requests: [
          reportRequest({
            status: 'PENDING',
            statusLabel: 'Pendente',
            reviewedByProfessorId: null,
            reviewerName: null,
            reviewedAt: null,
          }),
        ],
      }),
    );
    await page.settle();

    expect(page.text).toContain('Meu relatório');
    expect(page.element.querySelector('section[aria-labelledby="report-spaces"]')).toBeNull();
    expect(headers('report-requests')).not.toContain('Solicitante');
    expect(sectionRows('report-requests')[0]).toContain('Pendente');
  });

  it('should say when the period has no request', async () => {
    await render('USER');
    expectReport('USER').flush(requestReport({ audience: 'USER', spaces: [], requests: [] }));
    await page.settle();

    expect(page.text).toContain('Você não fez nenhuma solicitação no período.');
  });

  it('should generate the report again for the period typed', async () => {
    await render('USER');
    expectReport('USER').flush(requestReport({ audience: 'USER' }));
    await page.settle();

    await page.type(FROM, '01/09/2026');
    await page.type(TO, '30/09/2026');
    await page.click('Gerar relatório');

    const request = expectReport('USER');

    expect(request.request.params.get('from')).toBe('2026-09-01');
    expect(request.request.params.get('to')).toBe('2026-09-30');
    request.flush(
      requestReport({ audience: 'USER', from: '2026-09-01', to: '2026-09-30', requests: [] }),
    );
    await page.settle();

    expect(page.text).toContain('01/09/2026 a 30/09/2026');
  });

  it('should not call the API without the two dates', async () => {
    await render('USER');
    expectReport('USER').flush(requestReport({ audience: 'USER' }));
    await page.settle();

    await page.type(TO, '');
    await page.click('Gerar relatório');

    expect(page.errors()).toContain('Informe a data.');
  });

  it('should show on the field the period error of the back-end and take the old report away', async () => {
    await render('USER');
    expectReport('USER').flush(requestReport({ audience: 'USER' }));
    await page.settle();

    await page.type(FROM, '10/10/2026');
    await page.type(TO, '01/10/2026');
    await page.click('Gerar relatório');

    expectReport('USER').flush(
      apiErrorBody(422, 'Regra de negócio violada.', [
        { field: 'to', message: 'A data final deve ser igual ou posterior à data inicial.' },
      ]),
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    await page.settle();

    expect(page.errors()).toContain('A data final deve ser igual ou posterior à data inicial.');
    expect(page.element.querySelector('app-alert')).toBeNull();
    expect(page.element.querySelector('section[aria-labelledby="report-requests"]')).toBeNull();
    expect(page.button('Baixar PDF').hasAttribute('disabled')).toBe(true);
  });

  it('should show why the report could not be generated', async () => {
    await render('COLLABORATOR');
    expectReport('COLLABORATOR').flush(
      apiErrorBody(422, 'Sua conta não tem docente ativo vinculado a um centro acadêmico.'),
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Sua conta não tem docente ativo vinculado a um centro acadêmico.',
    );
    expect(page.button('Baixar PDF').hasAttribute('disabled')).toBe(true);
  });

  it('should download the PDF of the report on screen, not of the period being typed (RNF006)', async () => {
    const createObjectURL = vi.fn(() => 'blob:relatorio');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    let filename = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      filename = this.download;
    });

    await render('COLLABORATOR');
    expectReport('COLLABORATOR').flush(requestReport());
    await page.settle();

    await page.type(FROM, '01/01/2026');
    await page.click('Baixar PDF');

    const request = expectPdf('COLLABORATOR');
    const file = new Blob(['%PDF']);

    expect(request.request.params.get('from')).toBe('2026-10-01');
    expect(request.request.params.get('to')).toBe('2026-10-13');
    request.flush(file);
    await page.settle();

    expect(createObjectURL).toHaveBeenCalledWith(file);
    expect(filename).toBe('relatorio-colaborador-2026-10-01-a-2026-10-13.pdf');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:relatorio');
  });

  it('should say when the PDF could not be downloaded', async () => {
    await render('USER');
    expectReport('USER').flush(requestReport({ audience: 'USER' }));
    await page.settle();

    await page.click('Baixar PDF');
    expectPdf('USER').flush(new Blob(['erro']), { status: 500, statusText: 'Server Error' });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Não foi possível baixar o PDF. Tente novamente.',
    );
    expect(sectionRows('report-requests')).toHaveLength(1);
  });
});
