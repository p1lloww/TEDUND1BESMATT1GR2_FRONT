import { Routes } from '@angular/router';
import { RequestsHome } from './pages/requests-home/requests-home.component';

export const REQUESTS_ROUTES: Routes = [
  {
    path: '',
    component: RequestsHome,
  },
];