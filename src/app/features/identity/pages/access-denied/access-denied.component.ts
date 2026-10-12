import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { Auth } from '../../../../core/auth/services/auth.service';

@Component({
  selector: 'app-access-denied',
  imports: [MatButton, RouterLink],
  templateUrl: './access-denied.component.html',
  styleUrl: './access-denied.component.scss',
})
export class AccessDenied {
  private readonly auth = inject(Auth);

  readonly homeRoute = this.auth.homeRoute();
}
