import { CatalogSpace, MyRequest, SoftwareRequest } from '../models/software-request';

export function catalogSpace(overrides: Partial<CatalogSpace> = {}): CatalogSpace {
  return {
    id: 'lab-1',
    acronym: 'LAB3',
    name: 'Laboratório de Informática 3',
    computerLab: true,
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
