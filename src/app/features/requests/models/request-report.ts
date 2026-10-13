import { LicenseType, SpaceType } from '../../spaces/models/space';

/** De quem é o relatório: o do colaborador (RF037) ou o do usuário (RF047). */
export type ReportAudience = 'COLLABORATOR' | 'USER';

/** Espaço com todos os dados cadastrados; o rótulo do status vem pronto da API. */
export interface ReportSpace {
  id: string;
  acronym: string;
  name: string;
  type: SpaceType;
  description: string | null;
  capacity: number;
  location: string;
  registeredAt: string;
  status: string;
  statusLabel: string;
  inactivationReason: string | null;
}

export interface ReportSoftwareItem {
  softwareName: string;
  downloadUrl: string;
  licenseType: LicenseType;
  purpose: string;
}

/** Reserva ou solicitação de software feita no período. */
export interface ReportRequest {
  id: string;
  type: 'RESERVATION' | 'SOFTWARE';
  spaceId: string;
  spaceAcronym: string | null;
  spaceName: string | null;
  requesterProfessorId: string;
  requesterName: string | null;
  requestDate: string;
  /** Data e horários de uso; preenchidos somente para reservas. */
  usageDate: string | null;
  startTime: string | null;
  endTime: string | null;
  status: string;
  statusLabel: string;
  /** Motivo da reprovação, quando houver. */
  justification: string | null;
  reviewedByProfessorId: string | null;
  reviewerName: string | null;
  reviewedAt: string | null;
  /** Preenchidos somente para solicitações de software. */
  softwareItems: ReportSoftwareItem[] | null;
}

/** Relatório por período; o período compara com a data da solicitação (D40). */
export interface RequestReport {
  audience: ReportAudience;
  from: string;
  to: string;
  professorId: string;
  professorName: string;
  academicCenterId: string | null;
  academicCenterName: string | null;
  spaces: ReportSpace[];
  requests: ReportRequest[];
}
