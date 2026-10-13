import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ACADEMIC_ROUTES } from './academic.routes';

describe('ACADEMIC_ROUTES', () => {
  async function open(url: string): Promise<string> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'academic', children: ACADEMIC_ROUTES }]),
      ],
    });

    await RouterTestingHarness.create(url);

    return TestBed.inject(Router).url;
  }

  it('should open the reports at the report of the academic structure', async () => {
    expect(await open('/academic/relatorios')).toBe('/academic/relatorios/estrutura');
  });

  it('should open the report of the registered professors', async () => {
    expect(await open('/academic/relatorios/docentes')).toBe('/academic/relatorios/docentes');
  });
});
