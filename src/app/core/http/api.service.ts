import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { buildApiUrl } from './api-url';

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly readHeaders = new HttpHeaders({ Accept: 'application/json' });
  private readonly writeHeaders = new HttpHeaders({
    Accept: 'application/json',
    'Content-Type': 'application/json',
  });

  get<T>(path: string, params?: QueryParams): Observable<T> {
    return this.http.get<T>(buildApiUrl(path), {
      headers: this.readHeaders,
      params: this.toHttpParams(params),
    });
  }

  post<T>(path: string, body: unknown = null): Observable<T> {
    return this.http.post<T>(buildApiUrl(path), body, { headers: this.writeHeaders });
  }

  put<T>(path: string, body: unknown = null): Observable<T> {
    return this.http.put<T>(buildApiUrl(path), body, { headers: this.writeHeaders });
  }

  patch<T>(path: string, body: unknown = null): Observable<T> {
    return this.http.patch<T>(buildApiUrl(path), body, { headers: this.writeHeaders });
  }

  private toHttpParams(params?: QueryParams): HttpParams {
    let httpParams = new HttpParams();
    for (const [key, value] of Object.entries(params ?? {})) {
      if (value !== null && value !== undefined && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    }
    return httpParams;
  }
}
