import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { provideSceaMaterial } from '../../../../core/material/material.providers';
import { PageDriver } from '../../../../shared/testing/page-driver';
import {
  apiErrorBody,
  catalogSpace,
  myReservation,
  reservation,
} from '../../testing/requests.fixtures';
import { ReservationForm } from './reservation-form.component';

describe('ReservationForm', () => {
  async function setup(
    id?: string,
    query: Record<string, string> = {},
  ): Promise<{
    http: HttpTestingController;
    page: PageDriver<ReservationForm>;
    router: Router;
  }> {
    await TestBed.configureTestingModule({
      imports: [ReservationForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideSceaMaterial(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(id ? { id } : {}),
              queryParamMap: convertToParamMap(query),
            },
          },
        },
      ],
    }).compileComponents();

    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const page = new PageDriver(TestBed.createComponent(ReservationForm));
    page.fixture.detectChanges();

    return { http, page, router };
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should create a reservation with space, date and period (RF039)', async () => {
    const { http, page, router } = await setup();
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();

    await page.type('input[formControlName="usageDate"]', '20/10/2026');
    await page.type('input[formControlName="startTime"]', '08:00');
    await page.type('input[formControlName="endTime"]', '10:00');
    page.fixture.componentInstance['form'].controls.spaceId.setValue('lab-1');
    page.fixture.detectChanges();

    await page.click('Enviar reserva');

    const request = http.expectOne('/api/reservations');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      spaceId: 'lab-1',
      usageDate: '2026-10-20',
      startTime: '08:00',
      endTime: '10:00',
    });
    request.flush(reservation());
    await page.settle();

    expect(navigate).toHaveBeenCalledWith(['/requests/reservations']);
  });

  it('should load and update only a pending reservation (RF040)', async () => {
    const { http, page, router } = await setup('res-1');
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    http.expectOne('/api/my-requests').flush([myReservation()]);
    await page.settle();

    expect(page.text).toContain('Editar reserva');
    expect(page.input('input[formControlName="startTime"]').value).toBe('08:00');

    await page.type('input[formControlName="endTime"]', '11:00');
    await page.click('Salvar alterações');

    const request = http.expectOne('/api/reservations/res-1');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.endTime).toBe('11:00');
    expect(request.request.body.usageDate).toBe('2026-10-20');
    request.flush(reservation({ endTime: '11:00' }));
    await page.settle();
  });

  it('should block editing after the reservation leaves pending status', async () => {
    const { http, page } = await setup('res-1');

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    http
      .expectOne('/api/my-requests')
      .flush([myReservation({ status: 'APPROVED', statusLabel: 'Aprovada' })]);
    await page.settle();

    expect(page.text).toContain('Só é possível editar uma reserva Pendente');
    expect(page.text).toContain('Aprovada');
    expect(page.element.querySelector('form')).toBeNull();
  });

  it('should keep validation failures next to the fields', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();

    await page.click('Enviar reserva');

    expect(page.errors()).toContain('Escolha o espaço.');
    expect(page.errors()).toContain('Informe a data de uso.');
    expect(page.errors()).toContain('Informe a hora inicial.');
    expect(page.errors()).toContain('Informe a hora final.');
    http.expectNone('/api/reservations');
  });

  async function fillAndSend(page: PageDriver<ReservationForm>): Promise<void> {
    await page.type('input[formControlName="usageDate"]', '20/10/2026');
    await page.type('input[formControlName="startTime"]', '10:00');
    await page.type('input[formControlName="endTime"]', '08:00');
    page.fixture.componentInstance['form'].controls.spaceId.setValue('lab-1');
    page.fixture.detectChanges();
    await page.click('Enviar reserva');
  }

  it('should show the back-end validation next to the field (RN017)', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();
    await fillAndSend(page);

    http
      .expectOne('/api/reservations')
      .flush(
        apiErrorBody(400, 'Há campos inválidos na requisição.', [
          { field: 'endTime', message: 'A hora final deve ser posterior à hora inicial.' },
        ]),
        { status: 400, statusText: 'Bad Request' },
      );
    await page.settle();

    expect(page.errors()).toEqual(['A hora final deve ser posterior à hora inicial.']);
    expect(page.element.querySelector('app-alert')).toBeNull();
  });

  it('should show at the top a refusal that belongs to no field', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();
    await fillAndSend(page);

    http
      .expectOne('/api/reservations')
      .flush(apiErrorBody(422, 'Sua conta não tem docente ativo vinculado.'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Sua conta não tem docente ativo vinculado.',
    );
    expect(page.element.querySelector('form')).not.toBeNull();
  });

  it('should say when the institution has no active space to reserve', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([]);
    await page.settle();

    expect(page.text).toContain('Não há espaço acadêmico ativo na sua IES para reservar.');
    expect(page.element.querySelector('form')).toBeNull();
  });

  it('should show why the form could not be loaded', async () => {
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
    expect(page.element.querySelector('form')).toBeNull();
  });

  it('should say that the reservation to edit was not found (other author or unknown id)', async () => {
    const { http, page } = await setup('res-9');

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    http.expectOne('/api/my-requests').flush([myReservation()]);
    await page.settle();

    expect(page.text).toContain('Solicitação de reserva não encontrada.');
    expect(page.element.querySelector('form')).toBeNull();
  });

  it('should keep the space of the reservation as an option when it left the catalog', async () => {
    const { http, page } = await setup('res-1');

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    http.expectOne('/api/my-requests').flush([myReservation({ spaceId: 'inativado' })]);
    await page.settle();

    expect(page.fixture.componentInstance['spaceOptions']()).toEqual([
      { id: 'inativado', label: 'Espaço indisponível' },
      { id: 'lab-1', label: 'LAB3 · Laboratório de Informática 3' },
    ]);
    expect(page.fixture.componentInstance['form'].controls.spaceId.value).toBe('inativado');
  });

  it('should show why the back-end refused the change (RN022)', async () => {
    const { http, page } = await setup('res-1');

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    http.expectOne('/api/my-requests').flush([myReservation()]);
    await page.settle();

    await page.click('Salvar alterações');
    http.expectOne('/api/reservations/res-1').flush(
      apiErrorBody(422, 'Só é possível editar ou cancelar uma solicitação Pendente.', [
        {
          field: 'status',
          message: 'Só é possível editar ou cancelar uma solicitação Pendente.',
        },
      ]),
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Só é possível editar ou cancelar uma solicitação Pendente.',
    );
  });

  const FROM_CATALOG = {
    spaceId: 'lab-1',
    usageDate: '2026-10-20',
    startTime: '08:00',
    endTime: '10:00',
  };

  it('should open already filled when coming from the consultation of spaces (RF038)', async () => {
    const { http, page } = await setup(undefined, FROM_CATALOG);

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();

    expect(page.input('input[formControlName="usageDate"]').value).toBe('20/10/2026');
    expect(page.input('input[formControlName="startTime"]').value).toBe('08:00');
    expect(page.input('input[formControlName="endTime"]').value).toBe('10:00');
    expect(page.fixture.componentInstance['form'].controls.spaceId.value).toBe('lab-1');
  });

  it('should show the usage date as dd/mm/aaaa, whatever the language of the browser', async () => {
    const { http, page } = await setup(undefined, FROM_CATALOG);

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();

    const input = page.element.querySelector<HTMLInputElement>(
      'input[formControlName="usageDate"]',
    );
    expect(input?.type).toBe('text');
    expect(input?.value).toBe('20/10/2026');
  });

  it('should explain a usage date typed in another format', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();
    await page.type('input[formControlName="usageDate"]', '2026-10-20');
    await page.click('Enviar reserva');

    expect(page.text).toContain('Informe a data como dd/mm/aaaa.');
    http.expectNone('/api/reservations');
  });

  it('should show and send the times in 24 hours, whatever the language of the browser', async () => {
    const { http, page } = await setup(undefined, {
      ...FROM_CATALOG,
      startTime: '14:00',
      endTime: '15:30',
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();

    const start = page.input('input[formControlName="startTime"]');
    expect(start.type).toBe('text');
    expect(start.value).toBe('14:00');
    expect(page.input('input[formControlName="endTime"]').value).toBe('15:30');

    await page.click('Enviar reserva');

    const request = http.expectOne('/api/reservations');
    expect(request.request.body).toEqual({ ...FROM_CATALOG, startTime: '14:00', endTime: '15:30' });
  });

  it('should explain a time typed in another format', async () => {
    const { http, page } = await setup();

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();
    await page.type('input[formControlName="startTime"]', '25:00');
    await page.click('Enviar reserva');

    expect(page.text).toContain('Informe a hora como hh:mm, de 00:00 a 23:59.');
    http.expectNone('/api/reservations');
  });

  it('should not choose a space that is not in the catalog', async () => {
    const { http, page } = await setup(undefined, { ...FROM_CATALOG, spaceId: 'outro' });

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();

    expect(page.fixture.componentInstance['form'].controls.spaceId.value).toBe('');
  });

  it('should ignore the query parameters when editing', async () => {
    const { http, page } = await setup('res-1', { ...FROM_CATALOG, startTime: '14:00' });

    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    http.expectOne('/api/my-requests').flush([myReservation()]);
    await page.settle();

    expect(page.input('input[formControlName="startTime"]').value).toBe('08:00');
  });
});
