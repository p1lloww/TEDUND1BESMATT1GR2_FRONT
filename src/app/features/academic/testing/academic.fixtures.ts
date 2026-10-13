import { PageResponse } from '../../../shared/models/page';
import { Account } from '../../identity/models/account';
import {
  AcademicCenter,
  Course,
  CreatedProfessor,
  InstitutionDetails,
  InstitutionSummary,
  Professor,
  Shift,
} from '../models/academic';

export function pageOf<T>(content: T[], totalElements = content.length): PageResponse<T> {
  return { content, page: 0, size: 20, totalElements, totalPages: totalElements === 0 ? 0 : 1 };
}

export function institutionSummary(
  overrides: Partial<InstitutionSummary> = {},
): InstitutionSummary {
  return {
    id: 'ies-1',
    acronym: 'UCSAL',
    name: 'Universidade Católica do Salvador',
    centralEmail: 'contato@ucsal.br',
    centralPhone: '7132038800',
    registeredAt: '2026-10-01',
    status: 'ACTIVE',
    currentRectorName: 'Maria Souza',
    ...overrides,
  };
}

export function institutionDetails(
  overrides: Partial<InstitutionDetails> = {},
): InstitutionDetails {
  return {
    id: 'ies-1',
    acronym: 'UCSAL',
    name: 'Universidade Católica do Salvador',
    centralEmail: 'contato@ucsal.br',
    centralPhone: '7132038800',
    registeredAt: '2026-10-01',
    status: 'ACTIVE',
    currentRector: { id: 'r-1', name: 'Maria Souza', startedAt: '2026-10-01', endedAt: null },
    rectorHistory: [{ id: 'r-1', name: 'Maria Souza', startedAt: '2026-10-01', endedAt: null }],
    proRectorates: [
      {
        id: 'pr-1',
        name: 'Pró-Reitoria de Graduação',
        status: 'ACTIVE',
        currentProRector: {
          id: 'a-1',
          name: 'João Santana',
          startedAt: '2026-10-02',
          endedAt: null,
        },
        proRectorHistory: [],
      },
    ],
    ...overrides,
  };
}

export function academicCenter(overrides: Partial<AcademicCenter> = {}): AcademicCenter {
  return {
    id: 'ca-1',
    institutionId: 'ies-1',
    institutionAcronym: 'UCSAL',
    name: 'Escola de Engenharias',
    centralEmail: 'engenharias@ucsal.br',
    centralPhone: '71988887777',
    registeredAt: '2026-10-03',
    status: 'ACTIVE',
    currentCoordinator: null,
    coordinatorHistory: [],
    ...overrides,
  };
}

export function shift(overrides: Partial<Shift> = {}): Shift {
  return { id: 'turno-1', name: 'Matutino', status: 'ACTIVE', ...overrides };
}

export function course(overrides: Partial<Course> = {}): Course {
  return {
    id: 'curso-1',
    centerId: 'ca-1',
    centerName: 'Escola de Engenharias',
    acronym: 'ESW',
    description: 'Engenharia de Software',
    registeredAt: '2026-10-05',
    status: 'ACTIVE',
    shifts: [shift()],
    currentCoordinator: null,
    coordinatorHistory: [],
    ...overrides,
  };
}

export function professor(overrides: Partial<Professor> = {}): Professor {
  return {
    id: 'doc-1',
    accountId: 'conta-1',
    centerId: 'ca-1',
    centerName: 'Escola de Engenharias',
    registrationNumber: 'M-100',
    fullName: 'Ana Souza',
    email: 'ana@ucsal.br',
    phone: '71999990000',
    registeredAt: '2026-10-06',
    status: 'ACTIVE',
    statusHistory: [],
    ...overrides,
  };
}

export function createdProfessor(overrides: Partial<CreatedProfessor> = {}): CreatedProfessor {
  return {
    professor: professor(),
    accountId: 'conta-1',
    invitationSentTo: 'ana@ucsal.br',
    emailSent: true,
    ...overrides,
  };
}

export function account(overrides: Partial<Account> = {}): Account {
  return {
    id: 'conta-1',
    login: 'ana@ucsal.br',
    active: true,
    roles: ['USER'],
    passwordDefined: false,
    ...overrides,
  };
}

/** Corpo de erro no formato único do back-end. */
export function apiErrorBody(
  status: number,
  message: string,
  fields?: { field?: string; message: string }[],
) {
  return {
    status,
    error: 'Erro',
    message,
    path: '/',
    timestamp: '2026-10-12T12:00:00Z',
    ...(fields ? { fields } : {}),
  };
}
