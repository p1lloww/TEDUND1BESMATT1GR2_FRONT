import { LicenseType } from '../../spaces/models/space';

/** Ciclo da solicitação de software (RN024); o rótulo vem pronto da API em `statusLabel`. */
export type SoftwareRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELED' | 'INSTALLED';

export interface SoftwareItemData {
  softwareName: string;
  downloadUrl: string;
  licenseType: LicenseType;
  purpose: string;
}

export interface SoftwareItem extends SoftwareItemData {
  id: string;
}

/** Corpo do cadastro e da edição (RF044, RF045). O autor vem do token. */
export interface SoftwareRequestData {
  computerLabId: string;
  items: SoftwareItemData[];
}

export interface SoftwareRequest {
  id: string;
  computerLabId: string;
  requesterName: string;
  requesterCenterName: string;
  requestDate: string;
  status: SoftwareRequestStatus;
  statusLabel: string;
  items: SoftwareItem[];
}

/** Linha de "minhas solicitações" (RF042), que mistura reservas e pedidos de software. */
export interface MyRequest {
  id: string;
  type: 'RESERVATION' | 'SOFTWARE';
  /** Na solicitação de software, é o laboratório de informática. */
  spaceId: string;
  requestDate: string;
  /** Data e horários de uso; preenchidos somente para reservas. */
  usageDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  status: string;
  statusLabel: string;
  /** Motivo da reprovação, quando houver. */
  justification: string | null;
}

/** Espaço ativo da IES do usuário, como a consulta de espaços devolve (só o que estas telas usam). */
export interface CatalogSpace {
  id: string;
  acronym: string;
  name: string;
  /** Só laboratório de informática recebe solicitação de software (RN025). */
  computerLab: boolean;
}
