import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ComputerLab } from '../models/space';
import {
  apiErrorBody,
  computerLab,
  computerType,
  installedSoftware,
  space,
} from '../testing/spaces.fixtures';
import { Spaces } from './spaces.service';

describe('Spaces', () => {
  let service: Spaces;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(Spaces);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should list the spaces without sending the center (RN015)', () => {
    service.list().subscribe();

    const request = http.expectOne((candidate) => candidate.url === '/api/spaces');

    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys()).toEqual([]);
    request.flush([space()]);
  });

  it('should create a space without the center (RF025, RN015)', () => {
    const data = {
      acronym: 'LAB3',
      name: 'Laboratório de Informática 3',
      type: 'LABORATORY' as const,
      description: '',
      capacity: 30,
      location: 'Bloco B',
    };
    service.create(data).subscribe();

    const request = http.expectOne('/api/spaces');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(data);
    request.flush(space());
  });

  it('should update a space (RF028)', () => {
    const data = { acronym: 'LAB3', name: 'Lab 3', description: '', capacity: 25, location: 'B' };
    service.update('esp-1', data).subscribe();

    const request = http.expectOne('/api/spaces/esp-1');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(data);
    request.flush(space());
  });

  it('should ask for the preview of the deactivation and then confirm it (RF029, D38)', () => {
    service.deactivate('esp-1', 'Manutenção', false).subscribe();
    service.deactivate('esp-1', 'Manutenção', true).subscribe();

    const [preview, confirmed] = http.match('/api/spaces/esp-1/deactivate');

    expect(preview.request.method).toBe('PATCH');
    expect(preview.request.body).toEqual({ reason: 'Manutenção', confirmed: false });
    expect(confirmed.request.body).toEqual({ reason: 'Manutenção', confirmed: true });
    preview.flush({ deactivated: false, space: space(), affectedReservations: [] });
    confirmed.flush({ deactivated: true, space: space(), affectedReservations: [] });
  });

  it('should read the computer lab data', () => {
    let lab: ComputerLab | null = null;
    service.computerLab('esp-1').subscribe((found) => (lab = found));

    http.expectOne('/api/spaces/esp-1/computer-lab').flush(computerLab());

    expect(lab).toEqual(computerLab());
  });

  it('should answer null when the space is not a computer lab (404)', () => {
    let lab: ComputerLab | null | undefined;
    service.computerLab('esp-1').subscribe((found) => (lab = found));

    http
      .expectOne('/api/spaces/esp-1/computer-lab')
      .flush(apiErrorBody(404, 'O espaço não é laboratório de informática.'), {
        status: 404,
        statusText: 'Not Found',
      });

    expect(lab).toBeNull();
  });

  it('should keep the other failures of the computer lab as errors', () => {
    let status = 0;
    service.computerLab('esp-1').subscribe({ error: (error) => (status = error.status) });

    http
      .expectOne('/api/spaces/esp-1/computer-lab')
      .flush(apiErrorBody(500, 'Erro interno.'), { status: 500, statusText: 'Server Error' });

    expect(status).toBe(500);
  });

  it('should set the computer type of the lab (RF026)', () => {
    service.setComputerType('esp-1', 'tipo-1').subscribe();

    const request = http.expectOne('/api/spaces/esp-1/computer-lab');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ computerTypeId: 'tipo-1' });
    request.flush(computerLab());
  });

  it('should list only the active computer types', () => {
    service.activeComputerTypes().subscribe();

    const request = http.expectOne((candidate) => candidate.url === '/api/computer-types');

    expect(request.request.params.get('status')).toBe('ACTIVE');
    request.flush([computerType()]);
  });

  it('should list, register and update the software of a lab (RF027, RF028)', () => {
    const data = {
      name: 'IntelliJ IDEA',
      downloadUrl: 'https://www.jetbrains.com/idea/download',
      licenseType: 'PROPRIETARY' as const,
      purpose: 'Aulas de Java.',
      subjects: ['Arquitetura de Software'],
    };

    service.software('esp-1').subscribe();
    http.expectOne('/api/spaces/esp-1/software').flush([installedSoftware()]);

    service.registerSoftware('esp-1', data).subscribe();
    const created = http.expectOne('/api/spaces/esp-1/software');

    expect(created.request.method).toBe('POST');
    expect(created.request.body).toEqual(data);
    created.flush(installedSoftware());

    service.updateSoftware('esp-1', 'sw-1', data).subscribe();
    const updated = http.expectOne('/api/spaces/esp-1/software/sw-1');

    expect(updated.request.method).toBe('PUT');
    expect(updated.request.body).toEqual(data);
    updated.flush(installedSoftware());
  });
});
