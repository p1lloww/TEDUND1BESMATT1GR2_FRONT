import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../core/auth/auth.service';
import { HOME_URL } from '../core/auth/auth-urls';
import { MENU_ITEMS } from '../core/navigation/navigation';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  private readonly auth = inject(AuthService);

  protected readonly userLogin = this.auth.userLogin;

  protected readonly shortcuts = computed(() =>
    MENU_ITEMS.filter(
      (item) => item.path !== HOME_URL && (!item.roles || this.auth.hasAnyRole(item.roles)),
    ),
  );
}
