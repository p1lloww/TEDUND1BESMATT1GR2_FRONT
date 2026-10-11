import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Auth } from '../../../../core/auth/services/auth.service';

@Component({
  selector: 'app-access-denied',
  imports: [RouterLink],
  templateUrl: './access-denied.component.html',
  styleUrl: './access-denied.component.scss',
})
export class AccessDenied {
  private readonly auth = inject(Auth);

  readonly homeRoute = this.defaultAuthenticatedRoute();

  private defaultAuthenticatedRoute(): string {
    if (this.auth.hasAnyRole(['ADMIN'])) {
      return '/academic';
    }

    if (this.auth.hasAnyRole(['COLLABORATOR'])) {
      return '/spaces';
    }

    return '/requests';
  }
}