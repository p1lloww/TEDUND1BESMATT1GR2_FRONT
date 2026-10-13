import { CatalogSpace, MyRequest, SoftwareRequest } from '../models/software-request';
import { ReportRequest, ReportSpace, RequestReport } from '../models/request-report';
import { MyReservation, Reservation } from '../models/reservation';
import { CatalogSpaceDetails } from '../models/space-catalog';

export function catalogSpace(overrides: Partial<CatalogSpace> = {}): CatalogSpace {
  return {
    id: 'lab-1',
    acronym: 'LAB3',
    name: 'Laboratório de Informática 3',
    computerLab: true,
    ...overrides,
  };
}

export function catalogSpaceDetails(
  overrides: Partial<CatalogSpaceDetails> = {},
): CatalogSpaceDetails {
  return {
    ...catalogSpace(),
    academicCenterId: 'center-1',
    type: 'LABORATORY',
    description: 'Laboratório com projetor.',
    capacity: 30,
    location: 'Prédio B, 2º andar',
    computerTypeName: 'Desktop',
    softwares: [
      {
        id: 'soft-1',
        name: 'IntelliJ IDEA',
        downloadUrl: 'https://www.jetbrains.com/idea/download',
        licenseType: 'PROPRIETARY',
        purpose: 'Aulas de programação em Java.',
        subjects: ['Arquitetura de Software', 'POO'],
      },
    ],
    reservedPeriods: [{ usageDate: '2026-10-20', startTime: '08:00', endTime: '10:00' }],
    ...overrides,
  };
}

export function softwareRequest(overrides: Partial<SoftwareRequest> = {}): SoftwareRequest {
  return {
    id: 'sol-1',
    computerLabId: 'lab-1',
    requesterName: 'Maria Souza',
    requesterCenterName: 'Escola de Engenharias',
    requestDate: '2026-10-12',
    status: 'PENDING',
    statusLabel: 'Pendente',
    items: [
      {
        id: 'item-1',
        softwareName: 'IntelliJ IDEA',
        downloadUrl: 'https://www.jetbrains.com/idea/download',
        licenseType: 'PROPRIETARY',
        purpose: 'Aulas de programação em Java.',
      },
    ],
    ...overrides,
  };
}

export function myRequest(overrides: Partial<MyRequest> = {}): MyRequest {
  return {
    id: 'sol-1',
    type: 'SOFTWARE',
    spaceId: 'lab-1',
    requestDate: '2026-10-12',
    status: 'PENDING',
    statusLabel: 'Pendente',
    justification: null,
    ...overrides,
  };
}

export function myReservation(overrides: Partial<MyReservation> = {}): MyReservation {
  return {
    id: 'res-1',
    type: 'RESERVATION',
    spaceId: 'lab-1',
    requestDate: '2026-10-12',
    usageDate: '2026-10-20',
    startTime: '08:00',
    endTime: '10:00',
    status: 'PENDING',
    statusLabel: 'Pendente',
    justification: null,
    ...overrides,
  };
}

export function reservation(overrides: Partial<Reservation> = {}): Reservation {
  return {
    id: 'res-1',
    spaceId: 'lab-1',
    requesterProfessorId: 'prof-1',
    requesterName: 'Maria Souza',
    requesterCenterId: 'center-1',
    requesterCenterName: 'Escola de Engenharias',
    requestDate: '2026-10-12',
    usageDate: '2026-10-20',
    startTime: '08:00',
    endTime: '10:00',
    status: 'PENDING',
    statusLabel: 'Pendente',
    ...overrides,
  };
}

export function reportSpace(overrides: Partial<ReportSpace> = {}): ReportSpace {
  return {
    id: 'lab-1',
    acronym: 'LAB3',
    name: 'Laboratório de Informática 3',
    type: 'LABORATORY',
    description: 'Laboratório com 30 computadores.',
    capacity: 30,
    location: 'Prédio B, 2º andar',
    registeredAt: '2026-09-01',
    status: 'ACTIVE',
    statusLabel: 'Ativo',
    inactivationReason: null,
    ...overrides,
  };
}

export function reportRequest(overrides: Partial<ReportRequest> = {}): ReportRequest {
  return {
    id: 'res-1',
    type: 'RESERVATION',
    spaceId: 'lab-1',
    spaceAcronym: 'LAB3',
    spaceName: 'Laboratório de Informática 3',
    requesterProfessorId: 'prof-1',
    requesterName: 'Maria Souza',
    requestDate: '2026-10-05',
    usageDate: '2026-10-20',
    startTime: '08:00',
    endTime: '10:00',
    status: 'APPROVED',
    statusLabel: 'Aprovada',
    justification: null,
    reviewedByProfessorId: 'prof-2',
    reviewerName: 'Carlos Lima',
    reviewedAt: '2026-10-06T15:30:00Z',
    softwareItems: null,
    ...overrides,
  };
}

export function requestReport(overrides: Partial<RequestReport> = {}): RequestReport {
  return {
    audience: 'COLLABORATOR',
    from: '2026-10-01',
    to: '2026-10-13',
    professorId: 'prof-2',
    professorName: 'Carlos Lima',
    academicCenterId: 'center-1',
    academicCenterName: 'Escola de Engenharias',
    spaces: [reportSpace()],
    requests: [reportRequest()],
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
