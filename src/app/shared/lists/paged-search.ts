import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { Observable, Subscription } from 'rxjs';

import { generalMessage } from '../forms/field-messages';
import { DEFAULT_PAGE_SIZE, emptyPage, PageResponse } from '../models/page';

/**
 * Estado de uma listagem paginada com filtros: a página atual, o carregamento e a falha.
 * A tela só diz como buscar; filtrar volta para a primeira página e uma busca nova descarta a
 * resposta da anterior que ainda não chegou.
 */
export class PagedSearch<T, F extends object> {
  readonly page = signal<PageResponse<T>>(emptyPage<T>());
  readonly isLoading = signal(false);
  readonly error = signal('');

  private pageIndex = 0;
  private pageSize = DEFAULT_PAGE_SIZE;
  private pending?: Subscription;

  constructor(
    private readonly fetch: (filters: F, page: number, size: number) => Observable<PageResponse<T>>,
    private filters: F,
    private readonly failureMessage: string,
  ) {}

  search(filters: F): void {
    this.filters = filters;
    this.pageIndex = 0;
    this.load();
  }

  /** Liga direto no (page) do mat-paginator. */
  goTo(event: PageEvent): void {
    this.pageIndex = event.pageSize === this.pageSize ? event.pageIndex : 0;
    this.pageSize = event.pageSize;
    this.load();
  }

  reload(): void {
    this.load();
  }

  /** Depois que uma linha sai da lista: se era a última da página, volta para a anterior. */
  reloadAfterRemoval(): void {
    if (this.page().content.length <= 1 && this.pageIndex > 0) {
      this.pageIndex--;
    }

    this.load();
  }

  private load(): void {
    this.pending?.unsubscribe();
    this.isLoading.set(true);
    this.error.set('');

    this.pending = this.fetch(this.filters, this.pageIndex, this.pageSize).subscribe({
      next: (page) => {
        this.page.set(page);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.page.set(emptyPage<T>());
        this.error.set(generalMessage(error, [], this.failureMessage));
        this.isLoading.set(false);
      },
    });
  }
}
