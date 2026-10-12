import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';

import { Theme } from '../../../core/theme/theme.service';

/** Botão que alterna entre o tema claro e o escuro. */
@Component({
  selector: 'app-theme-toggle',
  imports: [MatIconButton, MatTooltip],
  templateUrl: './theme-toggle.component.html',
  styleUrl: './theme-toggle.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeToggle {
  private readonly theme = inject(Theme);

  protected readonly isDark = computed(() => this.theme.current() === 'dark');
  protected readonly label = computed(() =>
    this.isDark() ? 'Usar tema claro' : 'Usar tema escuro',
  );

  toggle(): void {
    this.theme.toggle();
  }
}
