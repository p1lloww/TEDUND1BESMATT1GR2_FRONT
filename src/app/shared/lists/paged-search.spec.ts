import { HttpErrorResponse } from '@angular/common/http';
import { PageEvent } from '@angular/material/paginator';
import { Observable, Subject } from 'rxjs';

import { PageResponse } from '../models/page';
import { PagedSearch } from './paged-search';

interface Filters {
  name: string;
}

function pageOf(items: string[], page = 0, size = 20, total = items.length): PageResponse<string> {
  return { content: items, page, size, totalElements: total, totalPages: Math.ceil(total / size) };
}

function pageEvent(pageIndex: number, pageSize: number): PageEvent {
  return { pageIndex, pageSize, length: 0 } as PageEvent;
}

describe('PagedSearch', () => {
  let calls: {
    filters: Filters;
    page: number;
    size: number;
    answer: Subject<PageResponse<string>>;
  }[];
  let search: PagedSearch<string, Filters>;

  beforeEach(() => {
    calls = [];
    search = new PagedSearch<string, Filters>(
      (filters, page, size): Observable<PageResponse<string>> => {
        const answer = new Subject<PageResponse<string>>();
        calls.push({ filters, page, size, answer });
        return answer;
      },
      { name: '' },
      'Não foi possível carregar a lista.',
    );
  });

  it('should load the first page with the initial filters', () => {
    search.reload();

    expect(search.isLoading()).toBe(true);
    expect(calls[0]).toMatchObject({ filters: { name: '' }, page: 0, size: 20 });

    calls[0].answer.next(pageOf(['UCSAL']));

    expect(search.isLoading()).toBe(false);
    expect(search.page().content).toEqual(['UCSAL']);
  });

  it('should go back to the first page when the filters change', () => {
    search.goTo(pageEvent(3, 20));
    search.search({ name: 'Católica' });

    expect(calls[1]).toMatchObject({ filters: { name: 'Católica' }, page: 0, size: 20 });
  });

  it('should keep the filters when the page changes', () => {
    search.search({ name: 'Católica' });
    search.goTo(pageEvent(2, 20));

    expect(calls[1]).toMatchObject({ filters: { name: 'Católica' }, page: 2, size: 20 });
  });

  it('should go back to the first page when the page size changes', () => {
    search.goTo(pageEvent(2, 20));
    search.goTo(pageEvent(2, 50));

    expect(calls[1]).toMatchObject({ page: 0, size: 50 });
  });

  it('should ignore the answer of a search that was replaced', () => {
    search.search({ name: 'Cat' });
    search.search({ name: 'Católica' });

    calls[0].answer.next(pageOf(['resposta atrasada']));
    calls[1].answer.next(pageOf(['UCSAL']));

    expect(search.page().content).toEqual(['UCSAL']);
  });

  it('should empty the list and say what happened when the search fails', () => {
    search.reload();
    calls[0].answer.next(pageOf(['UCSAL']));

    search.reload();
    calls[1].answer.error(new HttpErrorResponse({ status: 500 }));

    expect(search.page().content).toEqual([]);
    expect(search.error()).toBe('Não foi possível carregar a lista.');
    expect(search.isLoading()).toBe(false);
  });

  it('should clear the previous failure on a new search', () => {
    search.reload();
    calls[0].answer.error(new HttpErrorResponse({ status: 500 }));

    search.reload();

    expect(search.error()).toBe('');
  });

  it('should go back one page when the last row of a page is removed', () => {
    search.goTo(pageEvent(1, 20));
    calls[0].answer.next(pageOf(['última'], 1, 20, 21));

    search.reloadAfterRemoval();

    expect(calls[1]).toMatchObject({ page: 0, size: 20 });
  });

  it('should stay on the page when other rows remain after a removal', () => {
    search.goTo(pageEvent(1, 20));
    calls[0].answer.next(pageOf(['a', 'b'], 1, 20, 22));

    search.reloadAfterRemoval();

    expect(calls[1]).toMatchObject({ page: 1, size: 20 });
  });
});
