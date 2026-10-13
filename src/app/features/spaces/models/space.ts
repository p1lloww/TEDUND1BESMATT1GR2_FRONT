/** Tipo do espaço, como o back-end devolve (RN011). Não muda depois do cadastro (D29). */
export type SpaceType = 'LABORATORY' | 'ROOM' | 'AUDITORIUM';

/** Situação do cadastro do espaço. ACTIVE é o "disponível" da RN012. */
export type SpaceStatus = 'ACTIVE' | 'INACTIVE';

/** Tipo do software instalado (RN014). */
export type LicenseType = 'PROPRIETARY' | 'FREE';

export const SPACE_TYPE_OPTIONS: readonly { value: SpaceType; label: string }[] = [
  { value: 'LABORATORY', label: 'Laboratório' },
  { value: 'ROOM', label: 'Sala' },
  { value: 'AUDITORIUM', label: 'Auditório' },
];

export const SPACE_STATUS_OPTIONS: readonly { value: SpaceStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Disponível' },
  { value: 'INACTIVE', label: 'Inativo' },
];

export const LICENSE_TYPE_OPTIONS: readonly { value: LicenseType; label: string }[] = [
  { value: 'PROPRIETARY', label: 'Proprietário' },
  { value: 'FREE', label: 'Software livre' },
];

function labelOf<T extends string>(
  options: readonly { value: T; label: string }[],
  value: T,
): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

export function spaceTypeLabel(type: SpaceType): string {
  return labelOf(SPACE_TYPE_OPTIONS, type);
}

export function spaceStatusLabel(status: SpaceStatus): string {
  return labelOf(SPACE_STATUS_OPTIONS, status);
}

export function licenseTypeLabel(type: LicenseType): string {
  return labelOf(LICENSE_TYPE_OPTIONS, type);
}

/** Dados que a edição do espaço envia. O CA e o tipo ficam de fora (RN013, D29). */
export interface SpaceData {
  acronym: string;
  name: string;
  description: string;
  capacity: number;
  location: string;
}

/** Cadastro do espaço. O CA não vai: o back-end usa o do colaborador (RN015). */
export interface NewSpace extends SpaceData {
  type: SpaceType;
}

export interface Space {
  id: string;
  academicCenterId: string;
  acronym: string;
  name: string;
  type: SpaceType;
  description: string | null;
  capacity: number;
  location: string;
  registeredAt: string;
  status: SpaceStatus;
  inactivationReason: string | null;
}

/** Reserva aprovada, de hoje em diante, que a inativação do espaço afeta (D10, D38). */
export interface AffectedReservation {
  reservationId: string;
  usageDate: string;
  startTime: string;
  endTime: string;
  requesterName: string | null;
}

/** Resposta da inativação: a prévia (`deactivated: false`) ou a inativação feita (D38). */
export interface SpaceDeactivation {
  deactivated: boolean;
  space: Space;
  affectedReservations: AffectedReservation[];
}

export interface ComputerType {
  id: string;
  name: string;
  status: 'ACTIVE' | 'INACTIVE';
}

/** Dados de laboratório de informática de um espaço (RF026). */
export interface ComputerLab {
  spaceId: string;
  computerTypeId: string;
  computerTypeName: string;
}

export interface InstalledSoftwareData {
  name: string;
  downloadUrl: string;
  licenseType: LicenseType | null;
  purpose: string;
  subjects: string[];
}

/** Software instalado em um laboratório de informática (RF027). */
export interface InstalledSoftware extends InstalledSoftwareData {
  id: string;
  computerLabId: string;
  licenseType: LicenseType;
  installedAt: string;
}
