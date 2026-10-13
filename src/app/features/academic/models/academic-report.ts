import { RegistrationStatus } from '../../../shared/models/registration-status';

/** Os dois relatórios do administrador (RF023, RF024). */
export type AcademicReportKind = 'structure' | 'professors';

/** Quem emitiu o relatório (RN010, D41). */
export interface ReportIssuer {
  accountId: string;
  /** Só quando o administrador também é docente; o administrador inicial não tem nome. */
  name: string | null;
  email: string;
}

interface IssuedReport {
  issuedBy: ReportIssuer;
  /** Data e hora da emissão, em UTC (ISO 8601). */
  issuedAt: string;
}

export interface StructureProRectorate {
  id: string;
  name: string;
  status: RegistrationStatus;
  /** null quando ninguém ocupa o cargo hoje. */
  proRectorName: string | null;
}

export interface StructureCourse {
  id: string;
  acronym: string;
  description: string;
  registeredAt: string;
  status: RegistrationStatus;
  shifts: string[];
  coordinatorName: string | null;
}

export interface StructureCenter {
  id: string;
  name: string;
  centralEmail: string;
  centralPhone: string;
  registeredAt: string;
  status: RegistrationStatus;
  coordinatorName: string | null;
  courses: StructureCourse[];
}

export interface StructureInstitution {
  id: string;
  acronym: string;
  name: string;
  centralEmail: string;
  centralPhone: string;
  registeredAt: string;
  status: RegistrationStatus;
  rectorName: string | null;
  proRectorates: StructureProRectorate[];
  centers: StructureCenter[];
}

/** Toda a estrutura: cada IES com seus CAs e os cursos de cada CA, ativos e inativos (RF023, D41). */
export interface AcademicStructureReport extends IssuedReport {
  institutions: StructureInstitution[];
}

export interface ReportProfessor {
  id: string;
  registrationNumber: string;
  fullName: string;
  email: string;
  phone: string;
  registeredAt: string;
  status: RegistrationStatus;
}

export interface ProfessorsCenter {
  id: string;
  name: string;
  status: RegistrationStatus;
  professors: ReportProfessor[];
}

export interface ProfessorsInstitution {
  id: string;
  acronym: string;
  name: string;
  centers: ProfessorsCenter[];
}

/** Os docentes, cada um no seu CA; só entram IES e CAs que têm docente (RF024, D41). */
export interface ProfessorsReport extends IssuedReport {
  totalProfessors: number;
  institutions: ProfessorsInstitution[];
}
