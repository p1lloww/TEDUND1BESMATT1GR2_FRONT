import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { Auth } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.accessToken();

  const publicAuthEndpoints = ['/auth/login', '/auth/password/forgot', '/auth/password'];

  const isPublicAuthRequest = publicAuthEndpoints.some((endpoint) =>
    request.url.endsWith(endpoint),
  );

  const authenticatedRequest =
    token && !isPublicAuthRequest
      ? request.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : request;

  return next(authenticatedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isPublicAuthRequest) {
        auth.clearSession();

        const currentUrl = router.url;

        void router.navigate(['/login'], {
          queryParams: currentUrl.startsWith('/login')
            ? { sessionExpired: true }
            : { sessionExpired: true, returnUrl: currentUrl },
        });
      }

      return throwError(() => error);
    }),
  );
};
