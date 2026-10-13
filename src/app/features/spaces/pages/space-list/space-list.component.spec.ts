import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PageDriver } from '../../../../shared/testing/page-driver';
import { Space } from '../../models/space';
import { apiErrorBody, space } from '../../testing/spaces.fixtures';
import { SpaceList } from './space-list.component';

const SPACES: Space[] = [
  space(),
  space({ id: 'esp-2', acronym: 'AUD1', name: 'Auditório Central', type: 'AUDITORIUM' }),
  space({ id: 'esp-3', acronym: 'S201', name: 'Sala 201', type: 'ROOM', status: 'INACTIVE' }),
];

describe('SpaceList', () => {
  let http: HttpTestingController;
  let page: PageDriver<SpaceList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpaceList],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(SpaceList));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  async function load(spaces = SPACES): Promise<void> {
    http.expectOne('/api/spaces').flush(spaces);
    await page.settle();
  }

  async function filter(value: Record<string, string>): Promise<void> {
    page.fixture.componentInstance['filters'].patchValue(value);
    await page.click('Filtrar');
  }

  it('should list the spaces of the center with type, capacity and status', async () => {
    await load();

    const rows = page.rows();

    expect(rows).toHaveLength(3);
    expect(rows[0]).toContain('LAB3');
    expect(rows[0]).toContain('Laboratório de Informática 3');
    expect(rows[0]).toContain('Laboratório');
    expect(rows[0]).toContain('30 pessoas');
    expect(rows[0]).toContain('Bloco B, 2º andar');
    expect(rows[0]).toContain('Disponível');
    expect(rows[2]).toContain('Inativo');
    expect(page.button('Abrir').getAttribute('href')).toBe('/esp-1');
  });

  it('should filter by acronym or name, ignoring case', async () => {
    await load();

    await filter({ text: 'audit' });
    expect(page.rows().map((row) => row.slice(0, 4))).toEqual(['AUD1']);

    await filter({ text: 's201' });
    expect(page.rows().map((row) => row.slice(0, 4))).toEqual(['S201']);
  });

  it('should filter by type and status without calling the back-end again', async () => {
    await load();

    await filter({ type: 'ROOM' });
    expect(page.rows()).toHaveLength(1);

    await filter({ type: '', status: 'ACTIVE' });
    expect(page.rows()).toHaveLength(2);

    await page.click('Limpar filtros');
    expect(page.rows()).toHaveLength(3);
  });

  it('should say when nothing was found', async () => {
    await load([]);

    expect(page.text).toContain('Nenhum espaço encontrado.');
  });

  it('should show why the list could not be loaded', async () => {
    http
      .expectOne('/api/spaces')
      .flush(apiErrorBody(422, 'A conta não está vinculada a um docente ativo.'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'A conta não está vinculada a um docente ativo.',
    );
  });
});
