import { formatDate } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';

import { PageDriver } from '../../../../shared/testing/page-driver';
import { AcademicReportKind } from '../../models/academic-report';
import { apiErrorBody, professorsReport, structureReport } from '../../testing/academic.fixtures';
import { AcademicReportPage } from './academic-report.component';

const STRUCTURE = '/api/academic-reports/structure';
const PROFESSORS = '/api/academic-reports/professors';

describe('AcademicReportPage', () => {
  let http: HttpTestingController;
  let page: PageDriver<AcademicReportPage>;

  async function render(report: AcademicReportKind): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [AcademicReportPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { report } } } },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(AcademicReportPage));
    page.fixture.detectChanges();
  }

  function text(selector: string): string[] {
    return Array.from(page.element.querySelectorAll(selector)).map((element) =>
      (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  /** Os pares rótulo e valor de uma lista de dados, como "Reitor: Maria Souza". */
  function data(selector: string, index = 0): string[] {
    const scope = page.element.querySelectorAll(selector)[index];

    return Array.from(scope?.querySelectorAll('dl > div') ?? []).map((pair) => {
      const clean = (part: string) =>
        (pair.querySelector(part)?.textContent ?? '').replace(/\s+/g, ' ').trim();

      return `${clean('dt')}: ${clean('dd')}`;
    });
  }

  /** As linhas das tabelas, com as células separadas por " | ". */
  function rows(): string[] {
    return Array.from(page.element.querySelectorAll('tr.mat-mdc-row')).map((row) =>
      Array.from(row.querySelectorAll('td'))
        .map((cell) => (cell.textContent ?? '').replace(/\s+/g, ' ').trim())
        .join(' | '),
    );
  }

  function issue(): string[] {
    return data('.report-issue');
  }

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  // ---------------------------------------------------------------- estrutura (RF023)

  it('should show who issued the report and when (RN010)', async () => {
    await render('structure');
    http.expectOne(STRUCTURE).flush(structureReport());
    await page.settle();

    expect(page.text).toContain('Relatório da estrutura acadêmica');
    expect(issue()).toEqual([
      'Emitido por: admin@ucsal.br',
      `Emitido em: ${formatDate('2026-10-13T19:00:20Z', "dd/MM/yyyy 'às' HH:mm", 'en-US')}`,
    ]);
  });

  it('should show the name and the e-mail when the administrator is also a professor', async () => {
    await render('structure');
    http.expectOne(STRUCTURE).flush(
      structureReport({
        issuedBy: { accountId: 'conta-2', name: 'Ana Souza', email: 'ana@ucsal.br' },
      }),
    );
    await page.settle();

    expect(issue()).toContain('Emitido por: Ana Souza ana@ucsal.br');
  });

  it('should show each institution with its centers, courses and current links', async () => {
    await render('structure');
    http.expectOne(STRUCTURE).flush(structureReport());
    await page.settle();

    const [ucsal, abc] = text('section.page-section');

    expect(ucsal).toContain('UCSAL Universidade Católica do Salvador Ativo');
    expect(data('section.page-section > dl')).toEqual([
      'Reitor: Maria Souza',
      'E-mail: contato@ucsal.br',
      'Telefone: (71) 3203-8800',
      'Cadastrada em: 01/10/2026',
      'Pró-Reitoria de Graduação: José Lima',
      'Pró-Reitoria de Pesquisa: Não informadoPró-reitoria inativa',
    ]);

    const [engineering, arts] = text('article.report-center');

    expect(engineering).toContain('Escola de Engenharias Ativo');
    expect(data('article.report-center')).toEqual([
      'Coordenador: Ana Souza',
      'E-mail: engenharias@ucsal.br',
      'Telefone: (71) 3203-8811',
      'Cadastrado em: 02/10/2026',
    ]);
    expect(rows()).toEqual([
      'ES Engenharia de Software | Matutino, Noturno | Bruno Lima | 03/10/2026 | Ativo',
      'EC Engenharia Civil | Noturno | Não informado | 04/10/2026 | Inativo',
    ]);
    expect(arts).toContain('Escola de Artes Inativo');
    expect(data('article.report-center', 1)).toContain('Coordenador: Não informado');
    expect(arts).toContain('Nenhum curso vinculado.');

    expect(abc).toContain('ABC IES sem centros Inativo');
    expect(data('section.page-section > dl', 1)).toContain('Reitor: Não informado');
    expect(abc).toContain('Nenhum centro acadêmico vinculado.');
  });

  it('should say when no institution was registered', async () => {
    await render('structure');
    http.expectOne(STRUCTURE).flush(structureReport({ institutions: [] }));
    await page.settle();

    expect(page.text).toContain('Nenhuma IES cadastrada.');
    expect(issue()).toContain('Emitido por: admin@ucsal.br');
  });

  // ---------------------------------------------------------------- docentes (RF024)

  it('should show each professor under its center, with the total', async () => {
    await render('professors');
    http.expectOne(PROFESSORS).flush(professorsReport());
    await page.settle();

    expect(page.text).toContain('Relatório do cadastro docente');
    expect(issue()).toContain('Emitido por: admin@ucsal.br');
    expect(issue()).toContain('Docentes cadastrados: 2');
    expect(text('section.page-section')[0]).toContain('UCSAL Universidade Católica do Salvador');
    expect(text('article.report-center')[0]).toContain('Escola de Engenharias Ativo');
    expect(rows()).toEqual([
      'Ana Souza | M-1 | ana@ucsal.br (71) 98888-7777 | 06/10/2026 | Ativo',
      'Bruno Lima | M-2 | bruno@ucsal.br (71) 98888-6666 | 07/10/2026 | Inativo',
    ]);
  });

  it('should say when no professor was registered', async () => {
    await render('professors');
    http.expectOne(PROFESSORS).flush(professorsReport({ totalProfessors: 0, institutions: [] }));
    await page.settle();

    expect(page.text).toContain('Nenhum docente cadastrado.');
    expect(issue()).toContain('Docentes cadastrados: 0');
  });

  // ---------------------------------------------------------------- emissão e PDF (RNF006)

  it('should mark the report on screen and link to the other one', async () => {
    await render('professors');
    http.expectOne(PROFESSORS).flush(professorsReport());
    await page.settle();

    expect(page.button('Cadastro docente').getAttribute('aria-current')).toBe('page');
    expect(page.button('Estrutura acadêmica').getAttribute('aria-current')).toBeNull();
    expect(page.button('Estrutura acadêmica').getAttribute('href')).toBe(
      '/academic/relatorios/estrutura',
    );
  });

  it('should issue the report again when asked', async () => {
    await render('structure');
    http.expectOne(STRUCTURE).flush(structureReport());
    await page.settle();

    await page.click('Atualizar');
    http.expectOne(STRUCTURE).flush(structureReport({ institutions: [] }));
    await page.settle();

    expect(page.text).toContain('Nenhuma IES cadastrada.');
  });

  it('should take the previous report off the screen when the new issue fails', async () => {
    await render('structure');
    http.expectOne(STRUCTURE).flush(structureReport());
    await page.settle();

    await page.click('Atualizar');
    http.expectOne(STRUCTURE).flush(apiErrorBody(404, 'Conta do administrador não encontrada.'), {
      status: 404,
      statusText: 'Not Found',
    });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Conta do administrador não encontrada.',
    );
    expect(text('section.page-section')).toHaveLength(0);
    expect(page.button('Baixar PDF').hasAttribute('disabled')).toBe(true);
  });

  it('should keep the download disabled while there is no report', async () => {
    await render('structure');

    expect(page.button('Baixar PDF').hasAttribute('disabled')).toBe(true);
    expect(page.button('Atualizar').hasAttribute('disabled')).toBe(true);

    http.expectOne(STRUCTURE).flush(structureReport());
    await page.settle();

    expect(page.button('Baixar PDF').hasAttribute('disabled')).toBe(false);
  });

  for (const [kind, url, prefix] of [
    ['structure', STRUCTURE, 'relatorio-estrutura-academica'],
    ['professors', PROFESSORS, 'relatorio-cadastro-docente'],
  ] as const) {
    it(`should download the PDF of the ${kind} report (RNF006)`, async () => {
      const createObjectURL = vi.fn(() => 'blob:relatorio');
      const revokeObjectURL = vi.fn();
      vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
      let filename = '';
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        filename = this.download;
      });

      await render(kind);
      http.expectOne(url).flush(kind === 'structure' ? structureReport() : professorsReport());
      await page.settle();

      await page.click('Baixar PDF');
      const file = new Blob(['%PDF']);
      http.expectOne(`${url}.pdf`).flush(file);
      await page.settle();

      expect(createObjectURL).toHaveBeenCalledWith(file);
      expect(filename).toBe(`${prefix}-${formatDate(new Date(), 'yyyy-MM-dd', 'en-US')}.pdf`);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:relatorio');
    });
  }

  it('should say when the PDF could not be downloaded and keep the report', async () => {
    await render('professors');
    http.expectOne(PROFESSORS).flush(professorsReport());
    await page.settle();

    await page.click('Baixar PDF');
    http
      .expectOne(`${PROFESSORS}.pdf`)
      .flush(new Blob(['erro']), { status: 500, statusText: 'Server Error' });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Não foi possível baixar o PDF. Tente novamente.',
    );
    expect(page.rows()).toHaveLength(2);
  });
});
