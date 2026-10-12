import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type AlertTone = 'info' | 'success' | 'warning' | 'error';

/** Mensagem de retorno no topo de um formulário ou de uma página. O texto vai como conteúdo. */
@Component({
  selector: 'app-alert',
  template: '<ng-content />',
  styleUrl: './alert.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"alert alert--" + tone()',
    // Erro interrompe o leitor de tela; os outros tons esperam a vez.
    '[attr.role]': 'tone() === "error" ? "alert" : "status"',
  },
})
export class Alert {
  readonly tone = input<AlertTone>('info');
}
