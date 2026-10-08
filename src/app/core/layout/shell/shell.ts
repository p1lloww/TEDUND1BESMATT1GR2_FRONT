import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { LOGIN_URL } from '../../auth/auth-urls';
import { ROLE_LABELS } from '../../auth/auth.models';
import { AuthService } from '../../auth/auth.service';
import { MENU_ITEMS } from '../../navigation/navigation';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closeMenu()' },
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly userLogin = this.auth.userLogin;
  protected readonly menuOpen = signal(false);

  protected readonly items = computed(() =>
    MENU_ITEMS.filter((item) => !item.roles || this.auth.hasAnyRole(item.roles)),
  );

  protected readonly roleLabels = computed(() =>
    this.auth
      .roles()
      .map((role) => ROLE_LABELS[role])
      .join(', '),
  );

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected logout(): void {
    this.auth.logout().subscribe(() => {
      void this.router.navigate([LOGIN_URL]);
    });
  }
}
