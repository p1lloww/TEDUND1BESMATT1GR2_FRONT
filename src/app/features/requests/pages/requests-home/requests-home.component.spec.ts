import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthRole } from '../../../../core/auth/models/auth';
import {
  buildSession,
  SESSION_STORAGE_KEY,
  storeSession,
} from '../../../../core/auth/testing/session';
import { RequestsHome } from './requests-home.component';

describe('RequestsHome', () => {
  afterEach(() => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  });

  async function render(roles: AuthRole[]): Promise<HTMLElement> {
    storeSession(buildSession(roles));

    await TestBed.configureTestingModule({
      imports: [RequestsHome],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(RequestsHome);
    fixture.detectChanges();

    return fixture.nativeElement as HTMLElement;
  }

  it('should offer the reservation, software and spaces tabs to the user profile', async () => {
    const element = await render(['USER']);
    const tabs = Array.from(element.querySelectorAll<HTMLAnchorElement>('a[mat-tab-link]'));

    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(['Reservas', 'Software', 'Espaços']);
    expect(tabs.map((tab) => tab.getAttribute('href'))).toEqual([
      '/reservas',
      '/software',
      '/espacos',
    ]);
    expect(element.querySelector('app-alert')).toBeNull();
  });

  it('should tell an account without the user profile that it has no screens yet', async () => {
    const element = await render(['COLLABORATOR']);

    expect(element.querySelector('a[mat-tab-link]')).toBeNull();
    expect(element.querySelector('app-alert')?.textContent).toContain(
      'Ainda não há telas de solicitações para o seu perfil.',
    );
  });
});
