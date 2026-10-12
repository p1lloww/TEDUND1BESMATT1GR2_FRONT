/** Tipo de operação registrada na auditoria (RF021). */
export type OperationType =
  'AUTHENTICATION' | 'CREATE' | 'UPDATE' | 'DEACTIVATE' | 'APPROVE' | 'REJECT';

export interface AuditLog {
  id: string;
  occurredAt: string;
  /** Nulo quando o back-end não registrou o responsável pela operação. */
  actorAccountId: string | null;
  operationType: OperationType;
  entityType: string;
  entityId: string;
  previousValues: Record<string, string>;
  newValues: Record<string, string>;
}

export interface AuditLogFilters {
  /** Datas no formato aaaa-mm-dd; as duas pontas entram no período. */
  from?: string;
  to?: string;
  accountId?: string;
  operationType?: OperationType | '';
  entityType?: string;
}

/** Usuário que pode ser escolhido no filtro: um docente, com a conta dele. */
export interface AuditUserOption {
  accountId: string;
  fullName: string;
  email: string;
}

/** Uma linha da comparação entre os valores anteriores e os novos de um registro. */
export interface ValueChange {
  field: string;
  label: string;
  previous: string;
  current: string;
  changed: boolean;
}

const OPERATION_LABELS: Record<OperationType, string> = {
  AUTHENTICATION: 'Autenticação',
  CREATE: 'Inclusão',
  UPDATE: 'Alteração',
  DEACTIVATE: 'Inativação',
  APPROVE: 'Aprovação',
  REJECT: 'Reprovação',
};

export const OPERATION_OPTIONS = (Object.keys(OPERATION_LABELS) as OperationType[]).map(
  (value) => ({ value, label: OPERATION_LABELS[value] }),
);

export function operationLabel(operation: OperationType): string {
  return OPERATION_LABELS[operation] ?? operation;
}

/** Nomes que o back-end dá às entidades auditadas. Um nome novo aparece como veio. */
const ENTITY_LABELS: Record<string, string> = {
  AcademicCenter: 'Centro acadêmico',
  CenterCoordinator: 'Coordenador de CA',
  ComputerLab: 'Laboratório de informática',
  ComputerType: 'Tipo de computador',
  Course: 'Curso',
  CourseCoordinator: 'Coordenador de curso',
  InstalledSoftware: 'Software instalado',
  Institution: 'IES',
  Professor: 'Docente',
  ProRectorate: 'Pró-reitoria',
  ProRectorateAppointment: 'Nomeação de pró-reitor',
  Rector: 'Reitor',
  Reservation: 'Reserva',
  Shift: 'Turno',
  SoftwareRequest: 'Solicitação de software',
  Space: 'Espaço',
  UserAccount: 'Conta de usuário',
};

export function entityLabel(entityType: string): string {
  return ENTITY_LABELS[entityType] ?? entityType;
}

/** Nomes dos campos mais comuns nos valores registrados. Um campo fora da lista aparece como veio. */
const FIELD_LABELS: Record<string, string> = {
  acronym: 'Sigla',
  capacity: 'Capacidade',
  centralEmail: 'E-mail central',
  centralPhone: 'Telefone central',
  computerLabId: 'Laboratório',
  description: 'Descrição',
  email: 'E-mail',
  endedAt: 'Fim',
  endTime: 'Horário final',
  fullName: 'Nome completo',
  items: 'Itens',
  location: 'Localização',
  login: 'Login',
  name: 'Nome',
  phone: 'Telefone',
  reason: 'Motivo',
  registeredAt: 'Data de cadastramento',
  registrationNumber: 'Matrícula',
  requestDate: 'Data da solicitação',
  result: 'Resultado',
  roles: 'Perfis',
  spaceId: 'Espaço',
  startedAt: 'Início',
  startTime: 'Horário inicial',
  status: 'Situação',
  type: 'Tipo',
  usageDate: 'Data de uso',
};

/**
 * Junta os valores anteriores e os novos, um campo por linha. Na inclusão não há valor anterior
 * e na leitura de um campo só de um lado o outro fica vazio.
 */
export function valueChanges(log: AuditLog): ValueChange[] {
  const fields = [...new Set([...Object.keys(log.previousValues), ...Object.keys(log.newValues)])];

  return fields
    .map((field) => {
      const previous = log.previousValues[field] ?? '';
      const current = log.newValues[field] ?? '';

      return {
        field,
        label: FIELD_LABELS[field] ?? field,
        previous,
        current,
        changed: previous !== current,
      };
    })
    .sort((left, right) => left.label.localeCompare(right.label, 'pt-BR'));
}
