import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Título da página, descrição opcional e ações. Os botões vão como conteúdo:
 *
 * <app-page-header title="Espaços acadêmicos" description="Laboratórios, salas e auditórios.">
 *   <a matButton="filled" routerLink="novo">Cadastrar espaço</a>
 * </app-page-header>
 */
@Component({
  selector: 'app-page-header',
  templateUrl: './page-header.component.html',
  styleUrl: './page-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly description = input('');
}
