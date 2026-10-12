import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { statusTone, StatusTone } from '../../models/status';

/**
 * Selo de status. Informe o código do status (o tom sai do mapa em models/status.ts) ou o tom
 * direto; o texto vai como conteúdo e é obrigatório, porque a cor nunca é a única pista.
 *
 * <app-status-badge status="PENDING">Pendente</app-status-badge>
 */
@Component({
  selector: 'app-status-badge',
  template: '<ng-content />',
  styleUrl: './status-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"badge badge--" + resolvedTone()',
  },
})
export class StatusBadge {
  readonly status = input<string | null>(null);
  readonly tone = input<StatusTone | null>(null);

  protected readonly resolvedTone = computed(() => this.tone() ?? statusTone(this.status()));
}
