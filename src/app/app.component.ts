import { Component, inject, signal } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { finalize } from 'rxjs';

import { AuthRole } from './core/auth/models/auth';
import { Auth } from './core/auth/services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class App {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly session = this.auth.session;
  readonly isLoggingOut = signal(false);

  canAccess(roles: readonly AuthRole[]): boolean {
    return this.auth.hasAnyRole(roles);
  }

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