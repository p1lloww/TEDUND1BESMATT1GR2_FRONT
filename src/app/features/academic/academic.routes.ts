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
      { path: '', pathMatch: 'full', redirectTo: 'instituicoes' },
      {
        path: 'instituicoes',
        loadComponent: () =>
          import('./pages/institution-list/institution-list.component').then(
            (component) => component.InstitutionList,
          ),
      },
      {
        path: 'instituicoes/nova',
        loadComponent: () =>
          import('./pages/institution-form/institution-form.component').then(
            (component) => component.InstitutionForm,
          ),
      },
      {
        path: 'instituicoes/:id',
        loadComponent: () =>
          import('./pages/institution-details/institution-details.component').then(
            (component) => component.InstitutionDetailsPage,
          ),
      },
      {
        path: 'instituicoes/:id/editar',
        loadComponent: () =>
          import('./pages/institution-form/institution-form.component').then(
            (component) => component.InstitutionForm,
          ),
      },
      {
        path: 'centros',
        loadComponent: () =>
          import('./pages/center-list/center-list.component').then(
            (component) => component.CenterList,
          ),
      },
      {
        path: 'centros/novo',
        loadComponent: () =>
          import('./pages/center-form/center-form.component').then(
            (component) => component.CenterForm,
          ),
      },
      {
        path: 'centros/:id',
        loadComponent: () =>
          import('./pages/center-details/center-details.component').then(
            (component) => component.CenterDetailsPage,
          ),
      },
      {
        path: 'centros/:id/editar',
        loadComponent: () =>
          import('./pages/center-form/center-form.component').then(
            (component) => component.CenterForm,
          ),
      },
      {
        path: 'cursos',
        loadComponent: () =>
          import('./pages/course-list/course-list.component').then(
            (component) => component.CourseList,
          ),
      },
      {
        path: 'cursos/novo',
        loadComponent: () =>
          import('./pages/course-form/course-form.component').then(
            (component) => component.CourseForm,
          ),
      },
      {
        path: 'cursos/:id',
        loadComponent: () =>
          import('./pages/course-details/course-details.component').then(
            (component) => component.CourseDetailsPage,
          ),
      },
      {
        path: 'cursos/:id/editar',
        loadComponent: () =>
          import('./pages/course-form/course-form.component').then(
            (component) => component.CourseForm,
          ),
      },
      {
        path: 'docentes',
        loadComponent: () =>
          import('./pages/professor-list/professor-list.component').then(
            (component) => component.ProfessorList,
          ),
      },
      {
        path: 'docentes/novo',
        loadComponent: () =>
          import('./pages/professor-form/professor-form.component').then(
            (component) => component.ProfessorForm,
          ),
      },
      {
        path: 'docentes/:id',
        loadComponent: () =>
          import('./pages/professor-details/professor-details.component').then(
            (component) => component.ProfessorDetailsPage,
          ),
      },
      {
        path: 'docentes/:id/editar',
        loadComponent: () =>
          import('./pages/professor-form/professor-form.component').then(
            (component) => component.ProfessorForm,
          ),
      },
      { path: 'relatorios', pathMatch: 'full', redirectTo: 'relatorios/estrutura' },
      { path: 'relatorios/estrutura', data: { report: 'structure' }, loadComponent: loadReport },
      { path: 'relatorios/docentes', data: { report: 'professors' }, loadComponent: loadReport },
    ],
  },
];
