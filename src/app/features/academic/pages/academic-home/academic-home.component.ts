import { Component } from '@angular/core';
import { MatTabLink, MatTabNav, MatTabNavPanel } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

/** Moldura do módulo Estrutura acadêmica: as abas de cada cadastro e dos relatórios, e a tela escolhida. */
@Component({
  imports: [MatTabLink, MatTabNav, MatTabNavPanel, RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-academic-home',
  styleUrl: './academic-home.component.scss',
  templateUrl: './academic-home.component.html',
})
export class AcademicHome {
  protected readonly tabs = [
    { path: 'instituicoes', label: 'IES' },
    { path: 'centros', label: 'Centros acadêmicos' },
    { path: 'cursos', label: 'Cursos' },
    { path: 'docentes', label: 'Docentes' },
    { path: 'relatorios', label: 'Relatórios' },
  ];
}
