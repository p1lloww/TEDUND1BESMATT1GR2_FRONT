import { Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatToolbar } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthRole } from './core/auth/models/auth';
import { MODULE_ROLES } from './core/auth/models/module-roles';
import { Auth } from './core/auth/services/auth.service';
import { Brand } from './shared/components/brand/brand.component';
import { ThemeToggle } from './shared/components/theme-toggle/theme-toggle.component';

interface NavigationLink {
  path: string;
  label: string;
  roles: readonly AuthRole[];
}

const NAVIGATION_LINKS: readonly NavigationLink[] = [
  { path: '/academic', label: 'Estrutura', roles: MODULE_ROLES.academic },
  { path: '/identity', label: 'Identidade', roles: MODULE_ROLES.identity },
  { path: '/spaces', label: 'Espaços', roles: MODULE_ROLES.spaces },
  { path: '/requests', label: 'Solicitações', roles: MODULE_ROLES.requests },
  { path: '/audit', label: 'Auditoria', roles: MODULE_ROLES.audit },
];

@Component({
  selector: 'app-root',
  imports: [Brand, MatButton, MatToolbar, RouterLink, RouterLinkActive, RouterOutlet, ThemeToggle],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class App {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly session = this.auth.session;
  readonly isLoggingOut = signal(false);
  readonly homeRoute = computed(() => (this.session() ? this.auth.homeRoute() : '/login'));

  /** Itens do menu que os perfis acumulados do usuário permitem (RNF002). */
  readonly links = computed(() => {
    const roles = this.auth.roles();

    return NAVIGATION_LINKS.filter((link) => link.roles.some((role) => roles.includes(role)));
  });

  logout(): void {
    if (this.isLoggingOut()) {
      return;
    }

    this.isLoggingOut.set(true);

    this.auth
      .logout()
      .pipe(
        finalize(() => {
          this.isLoggingOut.set(false);
          void this.router.navigate(['/login']);
        }),
      )
      .subscribe({
        error: () => {
          // A sessão local também é removida quando o backend não responde.
        },
      });
  }
}
