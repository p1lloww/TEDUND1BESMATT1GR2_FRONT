import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { statusTone, StatusTone } from '../../models/status';
import { StatusBadge } from './status-badge.component';

@Component({
  imports: [StatusBadge],
  template: '<app-status-badge [status]="status()" [tone]="tone()">Pendente</app-status-badge>',
})
class Host {
  readonly status = signal<string | null>('PENDING');
  readonly tone = signal<StatusTone | null>(null);
}

describe('StatusBadge', () => {
  function badge(fixture: { nativeElement: unknown }): Element | null {
    return (fixture.nativeElement as HTMLElement).querySelector('app-status-badge');
  }

  it('should take the tone from the status code and keep the label', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();

    expect(badge(fixture)?.textContent).toContain('Pendente');
    expect(badge(fixture)?.classList.contains('badge--warning')).toBe(true);
  });

  it('should let the screen choose the tone', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.tone.set('danger');
    fixture.detectChanges();

    expect(badge(fixture)?.classList.contains('badge--danger')).toBe(true);
  });

  it('should fall back to neutral for a status it does not know', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.status.set('ARCHIVED');
    fixture.detectChanges();

    expect(badge(fixture)?.classList.contains('badge--neutral')).toBe(true);
  });
});

describe('statusTone', () => {
  it('should cover the request life cycle (RN: Pendente, Aprovada, Reprovada, Cancelada, Finalizada, Instalada)', () => {
    expect(statusTone('PENDING')).toBe('warning');
    expect(statusTone('APPROVED')).toBe('success');
    expect(statusTone('REJECTED')).toBe('danger');
    expect(statusTone('CANCELED')).toBe('neutral');
    expect(statusTone('FINISHED')).toBe('info');
    expect(statusTone('INSTALLED')).toBe('info');
  });

  it('should cover registration status', () => {
    expect(statusTone('ACTIVE')).toBe('success');
    expect(statusTone('INACTIVE')).toBe('neutral');
  });

  it('should be neutral without a status', () => {
    expect(statusTone(null)).toBe('neutral');
    expect(statusTone(undefined)).toBe('neutral');
  });
});
