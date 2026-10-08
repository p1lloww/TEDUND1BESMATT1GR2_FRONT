import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-page-placeholder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-placeholder">
      <h1>{{ heading() }}</h1>
      <p>{{ summary() }}</p>
    </section>
  `,
  styles: `
    .page-placeholder {
      padding: 1.5rem;
    }
  `,
})
export class PagePlaceholder {
  readonly heading = input.required<string>();
  readonly summary = input('Módulo em construção.');
}
