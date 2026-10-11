import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { Auth } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.accessToken();

  const isLoginRequest = request.url.endsWith('/auth/login');

  const authenticatedRequest =
    token && !isLoginRequest
      ? request.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : request;

  return next(authenticatedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isLoginRequest) {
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
