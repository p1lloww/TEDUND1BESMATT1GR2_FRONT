import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationDialog } from './confirmation-dialog.component';

describe('ConfirmationDialog', () => {
  let component: ConfirmationDialog;
  let fixture: ComponentFixture<ConfirmationDialog>;
  let dialog: HTMLDialogElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(ConfirmationDialog);
    component = fixture.componentInstance;

    fixture.componentRef.setInput(
      'message',
      'Deseja realmente executar esta ação?',
    );
    fixture.detectChanges();

    dialog = fixture.nativeElement.querySelector('dialog');

    dialog.showModal = () => {
      dialog.setAttribute('open', '');
    };

    dialog.close = () => {
      dialog.removeAttribute('open');
    };
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should open and close the dialog', () => {
    component.open();
    expect(dialog.hasAttribute('open')).toBe(true);

    component.close();
    expect(dialog.hasAttribute('open')).toBe(false);
  });

  it('should emit the confirmation event', () => {
    let confirmed = false;

    component.confirmed.subscribe(() => {
      confirmed = true;
    });

    component.open();
    component.confirm();

    expect(confirmed).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(false);
  });

  it('should emit the cancellation event', () => {
    let cancelled = false;

    component.cancelled.subscribe(() => {
      cancelled = true;
    });

    component.open();
    component.cancel();

    expect(cancelled).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(false);
  });
});