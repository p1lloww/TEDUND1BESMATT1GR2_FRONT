import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Alert, AlertTone } from './alert.component';

@Component({
  imports: [Alert],
  template: '<app-alert [tone]="tone()">Sua sessão expirou.</app-alert>',
})
class Host {
  readonly tone = signal<AlertTone>('warning');
}

describe('Alert', () => {
  it('should show the message with the class of its tone', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();

    const alert = (fixture.nativeElement as HTMLElement).querySelector('app-alert');

    expect(alert?.textContent).toContain('Sua sessão expirou.');
    expect(alert?.classList.contains('alert--warning')).toBe(true);
    expect(alert?.getAttribute('role')).toBe('status');
  });

  it('should announce an error right away', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.tone.set('error');
    fixture.detectChanges();

    const alert = (fixture.nativeElement as HTMLElement).querySelector('app-alert');

    expect(alert?.classList.contains('alert--error')).toBe(true);
    expect(alert?.getAttribute('role')).toBe('alert');
  });
});
