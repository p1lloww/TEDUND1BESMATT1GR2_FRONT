/** Situação de um cadastro (IES, CA, curso, docente), como o back-end devolve. */
export type RegistrationStatus = 'ACTIVE' | 'INACTIVE';

const LABELS: Record<RegistrationStatus, string> = {
  ACTIVE: 'Ativo',
  INACTIVE: 'Inativo',
};

export function registrationStatusLabel(status: RegistrationStatus): string {
  return LABELS[status] ?? status;
}

export const REGISTRATION_STATUS_OPTIONS: readonly { value: RegistrationStatus; label: string }[] =
  [
    { value: 'ACTIVE', label: 'Ativo' },
    { value: 'INACTIVE', label: 'Inativo' },
  ];
