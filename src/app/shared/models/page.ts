/** Página de uma listagem, no formato único do back-end (PADRAO_API, PageResponse). */
export interface PageResponse<T> {
  content: T[];
  /** Começa em zero, como o pageIndex do mat-paginator. */
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [10, 20, 50];

export function emptyPage<T>(): PageResponse<T> {
  return { content: [], page: 0, size: DEFAULT_PAGE_SIZE, totalElements: 0, totalPages: 0 };
}
