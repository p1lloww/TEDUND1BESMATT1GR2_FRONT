import { LicenseType, SpaceType } from '../../spaces/models/space';
import { CatalogSpace } from './software-request';

/** Software instalado em um laboratório de informática, como a consulta de espaços devolve. */
export interface CatalogSoftware {
  id: string;
  name: string;
  downloadUrl: string;
  licenseType: LicenseType;
  purpose: string;
  subjects: string[];
}

/** Reserva aprovada do espaço: só quando, sem o solicitante (D39). */
export interface ReservedPeriod {
  usageDate: string;
  startTime: string;
  endTime: string;
}

/** Espaço ativo da IES do usuário, com recursos e períodos reservados (RF038). */
export interface CatalogSpaceDetails extends CatalogSpace {
  academicCenterId: string;
  type: SpaceType;
  description: string | null;
  capacity: number;
  location: string;
  /** null quando o espaço não é laboratório de informática. */
  computerTypeName: string | null;
  softwares: CatalogSoftware[];
  reservedPeriods: ReservedPeriod[];
}

/** Data e faixa de horário de uma consulta de disponibilidade. */
export interface AvailabilityQuery {
  date: string;
  startTime: string;
  endTime: string;
}

/** Resposta do back-end: se o espaço está livre na data e faixa pedidas (D01, RN020). */
export interface Availability extends AvailabilityQuery {
  spaceId: string;
  available: boolean;
}
