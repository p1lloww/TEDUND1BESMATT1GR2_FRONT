import { RegistrationStatus } from '../../../shared/models/registration-status';

/** Nomeação de reitor ou pró-reitor. `endedAt` nulo: é a nomeação atual. */
export interface Appointment {
  id: string;
  name: string;
  startedAt: string;
  endedAt: string | null;
}

export interface ProRectorate {
  id: string;
  name: string;
  status: RegistrationStatus;
  currentProRector: Appointment | null;
  proRectorHistory: Appointment[];
}

export interface InstitutionSummary {
  id: string;
  acronym: string;
  name: string;
  centralEmail: string;
  centralPhone: string;
  registeredAt: string;
  status: RegistrationStatus;
  currentRectorName: string | null;
}

export interface InstitutionDetails {
  id: string;
  acronym: string;
  name: string;
  centralEmail: string;
  centralPhone: string;
  registeredAt: string;
  status: RegistrationStatus;
  currentRector: Appointment | null;
  rectorHistory: Appointment[];
  proRectorates: ProRectorate[];
}

export interface InstitutionData {
  acronym: string;
  name: string;
  centralEmail: string;
  centralPhone: string;
}

/** O reitor pode ser informado já no cadastro (RF005). */
export interface NewInstitution extends InstitutionData {
  rectorName?: string;
}

export interface InstitutionFilters {
  name?: string;
  acronym?: string;
  status?: RegistrationStatus | '';
}

/** Coordenação de um CA. `endedAt` nulo: é o coordenador atual. */
export interface Coordinator {
  id: string;
  professorId: string;
  professorName: string;
  startedAt: string;
  endedAt: string | null;
}

export interface AcademicCenter {
  id: string;
  institutionId: string;
  institutionAcronym: string;
  name: string;
  centralEmail: string;
  centralPhone: string;
  registeredAt: string;
  status: RegistrationStatus;
  currentCoordinator: Coordinator | null;
  coordinatorHistory: Coordinator[];
}

export interface AcademicCenterData {
  name: string;
  centralEmail: string;
  centralPhone: string;
}

/** A IES só é informada no cadastro: depois ela não muda (D27). */
export interface NewAcademicCenter extends AcademicCenterData {
  institutionId: string;
}

export interface AcademicCenterFilters {
  name?: string;
  institutionId?: string;
  status?: RegistrationStatus | '';
}

/** O que a escolha do coordenador precisa saber de um docente. */
export interface ProfessorOption {
  id: string;
  fullName: string;
  registrationNumber: string;
  centerName: string;
}
