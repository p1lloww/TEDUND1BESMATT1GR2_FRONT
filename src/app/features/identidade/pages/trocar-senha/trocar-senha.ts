import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';

import { LOGIN_URL } from '../../../../core/auth/auth-urls';
import { AuthService } from '../../../../core/auth/auth.service';
import { Alert } from '../../../../shared/ui/alert/alert';

@Component({
  selector: 'app-trocar-senha',
  imports: [Alert],
  templateUrl: './trocar-senha.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrocarSenha {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected logout(): void {
    this.auth.logout().subscribe(() => {
      void this.router.navigate([LOGIN_URL]);
    });
  }
}
