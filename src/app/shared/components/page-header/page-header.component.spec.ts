import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { PageHeader } from './page-header.component';

@Component({
  imports: [PageHeader],
  template: `
    <app-page-header title="Espaços acadêmicos" [description]="description">
      <button type="button">Cadastrar espaço</button>
    </app-page-header>
  `,
})
class Host {
  description = 'Laboratórios, salas e auditórios.';
}

describe('PageHeader', () => {
  it('should show the title, the description and the projected action', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('h1')?.textContent).toContain('Espaços acadêmicos');
    expect(page.querySelector('.page-header__description')?.textContent).toContain(
      'Laboratórios, salas e auditórios.',
    );
    expect(page.querySelector('.page-header__actions button')?.textContent).toContain(
      'Cadastrar espaço',
    );
  });

  it('should leave the description out when there is none', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.description = '';
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.page-header__description'),
    ).toBeNull();
  });
});
