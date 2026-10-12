import { ComponentFixture } from '@angular/core/testing';

/** Atalhos para ler e mexer na tela de um componente nos testes. */
export class PageDriver<T> {
  constructor(readonly fixture: ComponentFixture<T>) {}

  get element(): HTMLElement {
    return this.fixture.nativeElement as HTMLElement;
  }

  get text(): string {
    return this.element.textContent ?? '';
  }

  async settle(): Promise<void> {
    await this.fixture.whenStable();
    this.fixture.detectChanges();
    await this.fixture.whenStable();
  }

  input(selector: string): HTMLInputElement {
    const input = this.element.querySelector<HTMLInputElement>(selector);

    if (!input) {
      throw new Error(`Campo não encontrado: ${selector}`);
    }

    return input;
  }

  async type(selector: string, value: string): Promise<void> {
    const input = this.input(selector);

    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await this.settle();
  }

  button(label: string): HTMLElement {
    const button = Array.from(this.element.querySelectorAll<HTMLElement>('button, a')).find(
      (candidate) => candidate.textContent?.trim() === label,
    );

    if (!button) {
      throw new Error(`Botão não encontrado: ${label}`);
    }

    return button;
  }

  async click(label: string): Promise<void> {
    this.button(label).click();
    await this.settle();
  }

  errors(): string[] {
    return Array.from(this.element.querySelectorAll('mat-error')).map(
      (error) => error.textContent?.trim() ?? '',
    );
  }

  rows(): string[] {
    return Array.from(this.element.querySelectorAll('tr.mat-mdc-row')).map((row) =>
      (row.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }
}
