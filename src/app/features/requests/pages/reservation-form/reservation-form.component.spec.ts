import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { PageDriver } from '../../../../shared/testing/page-driver';
import { catalogSpace, myReservation, reservation } from '../../testing/requests.fixtures';
import { ReservationForm } from './reservation-form.component';

describe('ReservationForm', () => {
  async function setup(id?: string): Promise<{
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
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } },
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

    await page.type('input[type="date"]', '2026-10-20');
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

    expect(navigate).toHaveBeenCalledWith(['/requests/reservas']);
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
});
