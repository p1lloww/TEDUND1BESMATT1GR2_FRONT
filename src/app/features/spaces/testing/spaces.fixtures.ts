import {
  AffectedReservation,
  ComputerLab,
  ComputerType,
  InstalledSoftware,
  Space,
} from '../models/space';

export function space(overrides: Partial<Space> = {}): Space {
  return {
    id: 'esp-1',
    academicCenterId: 'ca-1',
    acronym: 'LAB3',
    name: 'Laboratório de Informática 3',
    type: 'LABORATORY',
    description: 'Bancadas com 30 computadores.',
    capacity: 30,
    location: 'Bloco B, 2º andar',
    registeredAt: '2026-10-10',
    status: 'ACTIVE',
    inactivationReason: null,
    ...overrides,
  };
}

export function computerType(overrides: Partial<ComputerType> = {}): ComputerType {
  return { id: 'tipo-1', name: 'Desktop', status: 'ACTIVE', ...overrides };
}

export function computerLab(overrides: Partial<ComputerLab> = {}): ComputerLab {
  return { spaceId: 'esp-1', computerTypeId: 'tipo-1', computerTypeName: 'Desktop', ...overrides };
}

export function installedSoftware(overrides: Partial<InstalledSoftware> = {}): InstalledSoftware {
  return {
    id: 'sw-1',
    computerLabId: 'esp-1',
    name: 'IntelliJ IDEA',
    downloadUrl: 'https://www.jetbrains.com/idea/download',
    licenseType: 'PROPRIETARY',
    purpose: 'Aulas de programação em Java.',
    subjects: ['Arquitetura de Software', 'Programação Orientada a Objetos'],
    installedAt: '2026-10-11T14:00:00Z',
    ...overrides,
  };
}

export function affectedReservation(
  overrides: Partial<AffectedReservation> = {},
): AffectedReservation {
  return {
    reservationId: 'res-1',
    usageDate: '2026-10-20',
    startTime: '19:00',
    endTime: '21:00',
    requesterName: 'Maria Souza',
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
