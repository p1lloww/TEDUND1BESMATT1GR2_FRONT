import { Routes } from '@angular/router';

import { AcademicHome } from './pages/academic-home/academic-home.component';

const loadReport = () =>
  import('./pages/academic-report/academic-report.component').then(
    (component) => component.AcademicReportPage,
  );

export const ACADEMIC_ROUTES: Routes = [
  {
    path: '',
    component: AcademicHome,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'institutions' },
      {
        path: 'institutions',
        loadComponent: () =>
          import('./pages/institution-list/institution-list.component').then(
            (component) => component.InstitutionList,
          ),
      },
      {
        path: 'institutions/new',
        loadComponent: () =>
          import('./pages/institution-form/institution-form.component').then(
            (component) => component.InstitutionForm,
          ),
      },
      {
        path: 'institutions/:id',
        loadComponent: () =>
          import('./pages/institution-details/institution-details.component').then(
            (component) => component.InstitutionDetailsPage,
          ),
      },
      {
        path: 'institutions/:id/edit',
        loadComponent: () =>
          import('./pages/institution-form/institution-form.component').then(
            (component) => component.InstitutionForm,
          ),
      },
      {
        path: 'centers',
        loadComponent: () =>
          import('./pages/center-list/center-list.component').then(
            (component) => component.CenterList,
          ),
      },
      {
        path: 'centers/new',
        loadComponent: () =>
          import('./pages/center-form/center-form.component').then(
            (component) => component.CenterForm,
          ),
      },
      {
        path: 'centers/:id',
        loadComponent: () =>
          import('./pages/center-details/center-details.component').then(
            (component) => component.CenterDetailsPage,
          ),
      },
      {
        path: 'centers/:id/edit',
        loadComponent: () =>
          import('./pages/center-form/center-form.component').then(
            (component) => component.CenterForm,
          ),
      },
      {
        path: 'courses',
        loadComponent: () =>
          import('./pages/course-list/course-list.component').then(
            (component) => component.CourseList,
          ),
      },
      {
        path: 'courses/new',
        loadComponent: () =>
          import('./pages/course-form/course-form.component').then(
            (component) => component.CourseForm,
          ),
      },
      {
        path: 'courses/:id',
        loadComponent: () =>
          import('./pages/course-details/course-details.component').then(
            (component) => component.CourseDetailsPage,
          ),
      },
      {
        path: 'courses/:id/edit',
        loadComponent: () =>
          import('./pages/course-form/course-form.component').then(
            (component) => component.CourseForm,
          ),
      },
      {
        path: 'professors',
        loadComponent: () =>
          import('./pages/professor-list/professor-list.component').then(
            (component) => component.ProfessorList,
          ),
      },
      {
        path: 'professors/new',
        loadComponent: () =>
          import('./pages/professor-form/professor-form.component').then(
            (component) => component.ProfessorForm,
          ),
      },
      {
        path: 'professors/:id',
        loadComponent: () =>
          import('./pages/professor-details/professor-details.component').then(
            (component) => component.ProfessorDetailsPage,
          ),
      },
      {
        path: 'professors/:id/edit',
        loadComponent: () =>
          import('./pages/professor-form/professor-form.component').then(
            (component) => component.ProfessorForm,
          ),
      },
      { path: 'reports', pathMatch: 'full', redirectTo: 'reports/structure' },
      { path: 'reports/structure', data: { report: 'structure' }, loadComponent: loadReport },
      { path: 'reports/professors', data: { report: 'professors' }, loadComponent: loadReport },
    ],
  },
];
