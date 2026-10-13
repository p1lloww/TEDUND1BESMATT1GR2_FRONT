import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import { PageResponse } from '../../../shared/models/page';
import {
  Course,
  CourseData,
  CourseFilters,
  NewCourse,
  ProfessorOption,
  Shift,
} from '../models/academic';

/** Quantos docentes a escolha do coordenador mostra de cada vez. */
const PROFESSOR_OPTIONS_LIMIT = 20;

/** Chamadas de curso, turnos e coordenador do curso (RF012 a RF014, RF020). */
@Injectable({ providedIn: 'root' })
export class Courses {
  private readonly api = inject(Api);

  search(filters: CourseFilters, page: number, size: number): Observable<PageResponse<Course>> {
    return this.api.get('/courses', { ...filters, page, size });
  }

  get(id: string): Observable<Course> {
    return this.api.get(`/courses/${id}`);
  }

  create(course: NewCourse): Observable<Course> {
    return this.api.post('/courses', course);
  }

  update(id: string, course: CourseData): Observable<Course> {
    return this.api.put(`/courses/${id}`, course);
  }

  deactivate(id: string): Observable<Course> {
    return this.api.patch(`/courses/${id}/deactivate`, null);
  }

  assignCoordinator(id: string, professorId: string): Observable<Course> {
    return this.api.put(`/courses/${id}/coordinator`, { professorId });
  }

  /** Os turnos que um curso pode receber: só os ativos da lista configurável. */
  activeShifts(): Observable<Shift[]> {
    return this.api.get('/shifts', { status: 'ACTIVE' });
  }

  /** Docentes ativos do CA do curso cujo nome contém o texto, para a escolha do coordenador. */
  searchProfessors(centerId: string, name: string): Observable<ProfessorOption[]> {
    return this.api
      .get<PageResponse<ProfessorOption>>('/professors', {
        name,
        centerId,
        status: 'ACTIVE',
        page: 0,
        size: PROFESSOR_OPTIONS_LIMIT,
      })
      .pipe(map((page) => page.content));
  }
}
