import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AcademicHome } from './academic-home.component';

describe('AcademicHome', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AcademicHome],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should offer one tab for each registry of the module and one for the reports', () => {
    const fixture = TestBed.createComponent(AcademicHome);
    fixture.detectChanges();

    const tabs = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a[mat-tab-link]'),
    );

    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
      'IES',
      'Centros acadêmicos',
      'Cursos',
      'Docentes',
      'Relatórios',
    ]);
    expect(tabs.map((tab) => tab.getAttribute('href'))).toEqual([
      '/institutions',
      '/centers',
      '/courses',
      '/professors',
      '/reports',
    ]);
  });
});
