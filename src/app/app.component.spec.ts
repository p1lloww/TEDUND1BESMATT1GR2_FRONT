import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { App } from './app.component';
import { buildSession, storeSession } from './core/auth/testing/session';

describe('App', () => {
  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    expect(app).toBeTruthy();
  });

  it('should hide the protected navigation without an authenticated session', () => {
    const fixture = TestBed.createComponent(App);

    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.app-header')).toBeNull();
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
  });

  it('should show only the modules the accumulated roles can access', () => {
    storeSession(buildSession(['COLLABORATOR', 'USER']));
    const fixture = TestBed.createComponent(App);

    fixture.detectChanges();

    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.app-navigation__link'),
    ).map((link) => link.textContent?.trim());

    expect(links).toEqual(['Espaços', 'Solicitações']);
  });

  it('should show the administration modules to the admin', () => {
    storeSession(buildSession(['ADMIN']));
    const fixture = TestBed.createComponent(App);

    fixture.detectChanges();

    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.app-navigation__link'),
    ).map((link) => link.textContent?.trim());

    expect(links).toEqual(['Estrutura', 'Identidade', 'Auditoria']);
  });
});
