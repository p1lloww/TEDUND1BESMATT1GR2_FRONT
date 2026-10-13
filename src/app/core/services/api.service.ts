import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

export type ApiQuery = Record<string, string | number | boolean | null | undefined>;

@Injectable({
  providedIn: 'root',
})
export class Api {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  /** Filtros vazios (null, undefined ou texto em branco) não vão para a URL. */
  get<T>(endpoint: string, query: ApiQuery = {}): Observable<T> {
    return this.http.get<T>(this.buildUrl(endpoint), { params: this.buildParams(query) });
  }

  /** Arquivo para download, como o PDF de um relatório. */
  getBlob(endpoint: string, query: ApiQuery = {}): Observable<Blob> {
    return this.http.get(this.buildUrl(endpoint), {
      params: this.buildParams(query),
      responseType: 'blob',
    });
  }

  post<T>(endpoint: string, body: unknown): Observable<T> {
    return this.http.post<T>(this.buildUrl(endpoint), body);
  }

  put<T>(endpoint: string, body: unknown): Observable<T> {
    return this.http.put<T>(this.buildUrl(endpoint), body);
  }

  patch<T>(endpoint: string, body: unknown): Observable<T> {
    return this.http.patch<T>(this.buildUrl(endpoint), body);
  }

  private buildParams(query: ApiQuery): HttpParams {
    let params = new HttpParams();

    for (const [name, value] of Object.entries(query)) {
      if (value === null || value === undefined || value === '') {
        continue;
      }

      params = params.set(name, String(value));
    }

    return params;
  }

  private buildUrl(endpoint: string): string {
    const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

    return `${this.baseUrl}${normalizedEndpoint}`;
  }
}
