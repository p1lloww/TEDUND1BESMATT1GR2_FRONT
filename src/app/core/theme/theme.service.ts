import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';

export type ThemeName = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'scea.theme';

/**
 * Tema claro ou escuro da interface. Sem escolha salva, segue o sistema operacional; a escolha
 * do usuário vira o atributo data-theme do <html>, que troca os valores dos tokens de cor.
 */
@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly document = inject(DOCUMENT);
  private readonly systemQuery = this.document.defaultView?.matchMedia?.(
    '(prefers-color-scheme: dark)',
  );

  private readonly systemPrefersDark = signal(this.systemQuery?.matches ?? false);
  private readonly chosen = signal<ThemeName | null>(this.readStored());

  readonly current = computed<ThemeName>(
    () => this.chosen() ?? (this.systemPrefersDark() ? 'dark' : 'light'),
  );

  constructor() {
    this.systemQuery?.addEventListener('change', (event) =>
      this.systemPrefersDark.set(event.matches),
    );

    effect(() => {
      const chosen = this.chosen();
      const root = this.document.documentElement;

      if (chosen) {
        root.setAttribute('data-theme', chosen);
      } else {
        root.removeAttribute('data-theme');
      }
    });
  }

  toggle(): void {
    const next: ThemeName = this.current() === 'dark' ? 'light' : 'dark';

    this.chosen.set(next);
    this.store(next);
  }

  private readStored(): ThemeName | null {
    try {
      const stored = this.document.defaultView?.localStorage.getItem(THEME_STORAGE_KEY);

      return stored === 'light' || stored === 'dark' ? stored : null;
    } catch {
      return null;
    }
  }

  private store(theme: ThemeName): void {
    try {
      this.document.defaultView?.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Sem armazenamento (navegação privada), a escolha vale só até recarregar a página.
    }
  }
}
