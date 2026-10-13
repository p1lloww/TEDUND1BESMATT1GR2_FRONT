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

/** Turno da lista configurável (RF012). */
export interface Shift {
  id: string;
  name: string;
  status: RegistrationStatus;
}

export interface Course {
  id: string;
  centerId: string;
  centerName: string;
  acronym: string;
  description: string;
  registeredAt: string;
  status: RegistrationStatus;
  shifts: Shift[];
  currentCoordinator: Coordinator | null;
  coordinatorHistory: Coordinator[];
}

export interface CourseData {
  acronym: string;
  description: string;
  shiftIds: string[];
}

/** O CA só é informado no cadastro: depois ele não muda. */
export interface NewCourse extends CourseData {
  centerId: string;
}

export interface CourseFilters {
  acronym?: string;
  description?: string;
  centerId?: string;
  status?: RegistrationStatus | '';
}

/** Mudança de situação do docente, com o motivo da inativação (RF017, RF018). */
export interface ProfessorStatusEntry {
  id: string;
  status: RegistrationStatus;
  reason: string | null;
  changedAt: string;
  changedByAccountId: string | null;
}

export interface Professor {
  id: string;
  /** Conta de acesso do docente (EST-11): perfis e link de senha. */
  accountId: string | null;
  centerId: string;
  centerName: string;
  registrationNumber: string;
  fullName: string;
  email: string;
  phone: string;
  registeredAt: string;
  status: RegistrationStatus;
  statusHistory: ProfessorStatusEntry[];
}

export interface ProfessorData {
  registrationNumber: string;
  fullName: string;
  email: string;
  phone: string;
}

/** O CA só é informado no cadastro: depois ele não muda (D30). */
export interface NewProfessor extends ProfessorData {
  centerId: string;
}

/** Resposta do cadastro do docente: nenhuma senha, só para onde foi o convite (D25). */
export interface CreatedProfessor {
  professor: Professor;
  accountId: string;
  invitationSentTo: string;
  /** false quando o e-mail do convite não saiu (IDA-11): o administrador reenvia depois. */
  emailSent: boolean;
}

export interface ProfessorFilters {
  name?: string;
  registrationNumber?: string;
  centerId?: string;
  status?: RegistrationStatus | '';
}
