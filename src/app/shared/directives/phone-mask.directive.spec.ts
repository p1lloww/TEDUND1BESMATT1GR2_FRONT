import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';

import { PhoneMask } from './phone-mask.directive';

@Component({
  imports: [FormsModule, PhoneMask],
  template: '<input appPhoneMask [(ngModel)]="phone" />',
})
class TestHost {
  phone = '';
}

describe('PhoneMask', () => {
  it('should display a Brazilian mobile phone mask', async () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector(
      'input',
    ) as HTMLInputElement;

    input.value = '71999999999';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(input.value).toBe('(71) 99999-9999');
    expect(fixture.componentInstance.phone).toBe('71999999999');
  });

  it('should display a Brazilian landline mask', async () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector(
      'input',
    ) as HTMLInputElement;

    input.value = '7133334444';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(input.value).toBe('(71) 3333-4444');
    expect(fixture.componentInstance.phone).toBe('7133334444');
  });
});