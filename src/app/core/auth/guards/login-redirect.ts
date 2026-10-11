import { Router, UrlTree } from '@angular/router';

/** Leva ao login guardando a rota pedida; `sessionExpired` faz a tela de login exibir o aviso. */
export function loginRedirect(router: Router, returnUrl: string, sessionExpired: boolean): UrlTree {
  return router.createUrlTree(['/login'], {
    queryParams: sessionExpired ? { returnUrl, sessionExpired: true } : { returnUrl },
  });
}
