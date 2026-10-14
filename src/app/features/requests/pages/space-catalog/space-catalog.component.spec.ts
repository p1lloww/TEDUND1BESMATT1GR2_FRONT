import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { provideSceaMaterial } from '../../../../core/material/material.providers';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { apiErrorBody, catalogSpaceDetails } from '../../testing/requests.fixtures';
import { SpaceCatalogPage } from './space-catalog.component';

const DAY = '/api/spaces/catalog?from=2026-10-20&to=2026-10-20';

function availabilityUrl(spaceId: string, endTime = '10:00'): string {
  return `/api/reservations/availability?spaceId=${spaceId}&date=2026-10-20&startTime=08:00&endTime=${endTime}`;
}

function availability(spaceId: string, available: boolean) {
  return { spaceId, date: '2026-10-20', startTime: '08:00', endTime: '10:00', available };
}

const ROOM = catalogSpaceDetails({
  id: 'sala-1',
  acronym: 'S101',
  name: 'Sala 101',
  type: 'ROOM',
  computerLab: false,
  computerTypeName: null,
  softwares: [],
  reservedPeriods: [],
});

describe('SpaceCatalogPage', () => {
  async function setup(): Promise<{
    http: HttpTestingController;
    page: PageDriver<SpaceCatalogPage>;
  }> {
    await TestBed.configureTestingModule({
      imports: [SpaceCatalogPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideSceaMaterial(),
      ],
    }).compileComponents();

    const http = TestBed.inject(HttpTestingController);
    const page = new PageDriver(TestBed.createComponent(SpaceCatalogPage));
    page.fixture.detectChanges();

    return { http, page };
  }

  async function search(page: PageDriver<SpaceCatalogPage>, endTime = '10:00'): Promise<void> {
    await page.type('input[formControlName="date"]', '20/10/2026');
    await page.type('input[formControlName="startTime"]', '08:00');
    await page.type('input[formControlName="endTime"]', endTime);
    await page.click('Consultar');
  }

  function cards(page: PageDriver<SpaceCatalogPage>): string[] {
    return Array.from(page.element.querySelectorAll('.catalog__space')).map((card) =>
      (card.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should show type, capacity, location, resources and reserved periods (RF038)', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([catalogSpaceDetails(), ROOM]);
    await page.settle();

    const [lab, room] = cards(page);

    expect(lab).toContain('LAB3 Laboratório de Informática 3');
    expect(lab).toContain('Laboratório');
    expect(lab).toContain('30 pessoas');
    expect(lab).toContain('Prédio B, 2º andar');
    expect(lab).toContain('Laboratório com projetor.');
    expect(lab).toContain('Desktop');
    expect(lab).toContain('IntelliJ IDEA · Proprietário');
    expect(lab).toContain('Disciplinas: Arquitetura de Software, POO');
    expect(lab).toContain('Períodos reservados de hoje em diante');
    expect(lab).toContain('20/10/2026, 08:00–10:00');

    expect(room).toContain('Sala');
    expect(room).toContain('Nenhum período reservado.');
    expect(room).not.toContain('Softwares instalados');
    expect(page.element.querySelector('app-status-badge')).toBeNull();
  });

  it('should say when a computer lab has no software registered', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([catalogSpaceDetails({ softwares: [] })]);
    await page.settle();

    expect(cards(page)[0]).toContain('Nenhum software registrado.');
  });

  it('should mark each space as available or unavailable in the period (D01, RN020)', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([catalogSpaceDetails(), ROOM]);
    await page.settle();
    await search(page);

    // Os períodos passam a ser os do dia pesquisado (D39).
    http.expectOne(DAY).flush([catalogSpaceDetails(), ROOM]);
    http.expectOne(availabilityUrl('lab-1')).flush(availability('lab-1', false));
    http.expectOne(availabilityUrl('sala-1')).flush(availability('sala-1', true));
    await page.settle();

    const [lab, room] = cards(page);

    expect(page.text).toContain('Disponibilidade em 20/10/2026, das 08:00 às 10:00.');
    expect(lab).toContain('Indisponível');
    expect(lab).toContain('Períodos reservados em 20/10/2026');
    expect(lab).not.toContain('Solicitar reserva');
    expect(room).toContain('Disponível');
    expect(room).not.toContain('Indisponível');
    expect(room).toContain('Solicitar reserva');
  });

  it('should take the space and the period to the new reservation', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([ROOM]);
    await page.settle();

    expect(page.button('Solicitar reserva').getAttribute('href')).toBe(
      '/requests/reservations/new?spaceId=sala-1',
    );

    await search(page);
    http.expectOne(DAY).flush([ROOM]);
    http.expectOne(availabilityUrl('sala-1')).flush(availability('sala-1', true));
    await page.settle();

    expect(page.button('Solicitar reserva').getAttribute('href')).toBe(
      '/requests/reservations/new?spaceId=sala-1&usageDate=2026-10-20&startTime=08:00&endTime=10:00',
    );
  });

  it('should ask for date and period before consulting', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([ROOM]);
    await page.settle();
    await page.click('Consultar');

    expect(page.errors()).toEqual([
      'Informe a data.',
      'Informe a hora inicial.',
      'Informe a hora final.',
    ]);
  });

  it('should show the back-end validation next to the field and keep the list', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([ROOM]);
    await page.settle();
    await search(page, '07:00');

    http.expectOne(DAY).flush([ROOM]);
    http
      .expectOne(availabilityUrl('sala-1', '07:00'))
      .flush(
        apiErrorBody(422, 'A hora final deve ser posterior à hora inicial.', [
          { field: 'endTime', message: 'A hora final deve ser posterior à hora inicial.' },
        ]),
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    await page.settle();

    expect(page.errors()).toEqual(['A hora final deve ser posterior à hora inicial.']);
    expect(page.element.querySelector('app-alert')).toBeNull();
    expect(page.element.querySelector('app-status-badge')).toBeNull();
    expect(cards(page)).toHaveLength(1);
  });

  it('should show why the spaces could not be consulted (RN030)', async () => {
    const { http, page } = await setup();

    http
      .expectOne('/api/spaces/catalog')
      .flush(apiErrorBody(422, 'Sua conta não tem docente ativo vinculado.'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Sua conta não tem docente ativo vinculado.',
    );
    expect(cards(page)).toHaveLength(0);
  });

  it('should say when the institution has no active space', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([]);
    await page.settle();

    expect(page.text).toContain('Não há espaço acadêmico ativo na sua IES.');

    await search(page);
    http.expectOne(DAY).flush([]);
    await page.settle();

    expect(page.text).toContain('Não há espaço acadêmico ativo na sua IES.');
  });

  it('should go back to the periods from today on when the filter is cleared', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([ROOM]);
    await page.settle();
    await search(page);
    http.expectOne(DAY).flush([ROOM]);
    http.expectOne(availabilityUrl('sala-1')).flush(availability('sala-1', false));
    await page.settle();

    await page.click('Limpar');
    http.expectOne('/api/spaces/catalog').flush([ROOM]);
    await page.settle();

    expect(page.element.querySelector('app-status-badge')).toBeNull();
    expect(page.text).not.toContain('Disponibilidade em');
    expect(page.input('input[formControlName="date"]').value).toBe('');
    expect(page.errors()).toEqual([]);
  });
});
