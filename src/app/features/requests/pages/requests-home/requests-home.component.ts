import { Component, computed, inject } from '@angular/core';
import { MatTabLink, MatTabNav, MatTabNavPanel } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthRole } from '../../../../core/auth/models/auth';
import { Auth } from '../../../../core/auth/services/auth.service';
import { Alert } from '../../../../shared/components/alert/alert.component';

interface RequestsTab {
  path: string;
  label: string;
  roles: readonly AuthRole[];
}

const TABS: readonly RequestsTab[] = [
  { path: 'reservations', label: 'Reservas', roles: ['USER'] },
  { path: 'software', label: 'Software', roles: ['USER'] },
  { path: 'spaces', label: 'Espaços', roles: ['USER'] },
  { path: 'reports/user', label: 'Meu relatório', roles: ['USER'] },
  { path: 'reservation-review', label: 'Analisar reservas', roles: ['COLLABORATOR'] },
  { path: 'software-review', label: 'Analisar software', roles: ['COLLABORATOR'] },
  { path: 'reports/collaborator', label: 'Relatório do CA', roles: ['COLLABORATOR'] },
];

/** Moldura do módulo Solicitações: as abas que o perfil da conta alcança e a tela escolhida. */
@Component({
  imports: [
    Alert,
    MatTabLink,
    MatTabNav,
    MatTabNavPanel,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  selector: 'app-requests-home',
  styleUrl: './requests-home.component.scss',
  templateUrl: './requests-home.component.html',
})
export class RequestsHome {
  private readonly auth = inject(Auth);

  /** É só apresentação: quem autoriza de verdade é o back-end (RNF022). */
  protected readonly tabs = computed(() => TABS.filter((tab) => this.auth.hasAnyRole(tab.roles)));
}
