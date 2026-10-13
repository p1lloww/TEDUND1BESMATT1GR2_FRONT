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

  async function tabs(roles: AuthRole[]): Promise<HTMLAnchorElement[]> {
    const element = await render(roles);

    return Array.from(element.querySelectorAll<HTMLAnchorElement>('a[mat-tab-link]'));
  }

  it('should offer the reservation, software, spaces and report tabs to the user profile', async () => {
    const links = await tabs(['USER']);

    expect(links.map((tab) => tab.textContent?.trim())).toEqual([
      'Reservas',
      'Software',
      'Espaços',
      'Meu relatório',
    ]);
    expect(links.map((tab) => tab.getAttribute('href'))).toEqual([
      '/reservas',
      '/software',
      '/espacos',
      '/relatorios/usuario',
    ]);
  });

  it('should offer the review tabs and the report of the center to the collaborator profile', async () => {
    const links = await tabs(['COLLABORATOR']);

    expect(links.map((tab) => tab.textContent?.trim())).toEqual([
      'Analisar reservas',
      'Analisar software',
      'Relatório do CA',
    ]);
    expect(links.map((tab) => tab.getAttribute('href'))).toEqual([
      '/analise-reservas',
      '/analise-software',
      '/relatorios/colaborador',
    ]);
  });

  it('should offer every tab to an account with the two profiles', async () => {
    const links = await tabs(['USER', 'COLLABORATOR']);

    expect(links.map((tab) => tab.textContent?.trim())).toEqual([
      'Reservas',
      'Software',
      'Espaços',
      'Meu relatório',
      'Analisar reservas',
      'Analisar software',
      'Relatório do CA',
    ]);
  });

  it('should tell an account without a profile of the module that it has no screens yet', async () => {
    const element = await render(['ADMIN']);

    expect(element.querySelector('a[mat-tab-link]')).toBeNull();
    expect(element.querySelector('app-alert')?.textContent).toContain(
      'Ainda não há telas de solicitações para o seu perfil.',
    );
  });
});
