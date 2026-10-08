import { environment } from '../../../environments/environment';

export const API_BASE_URL = environment.apiUrl.replace(/\/+$/, '');

export function buildApiUrl(path: string): string {
  return `${API_BASE_URL}/${path.replace(/^\/+/, '')}`;
}

export function isApiUrl(url: string): boolean {
  return url === API_BASE_URL || url.startsWith(`${API_BASE_URL}/`);
}
