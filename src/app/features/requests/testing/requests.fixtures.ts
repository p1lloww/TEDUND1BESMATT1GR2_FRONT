import { CatalogSpace, MyRequest, SoftwareRequest } from '../models/software-request';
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
