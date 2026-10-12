import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Símbolo e nome do sistema. onBrand: versão para cima da barra superior. */
@Component({
  selector: 'app-brand',
  templateUrl: './brand.component.html',
  styleUrl: './brand.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.brand--on-brand]': 'onBrand()',
  },
})
export class Brand {
  readonly onBrand = input(false);
}
