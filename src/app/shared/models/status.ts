export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/**
 * Tom do selo para cada status que o back-end devolve (ReservationStatus, SoftwareRequestStatus,
 * RegistrationStatus, AccountStatus e SpaceStatus). O texto do selo é o rótulo vindo da API.
 */
const STATUS_TONES: Readonly<Record<string, StatusTone>> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  CANCELED: 'neutral',
  FINISHED: 'info',
  INSTALLED: 'info',
  ACTIVE: 'success',
  INACTIVE: 'neutral',
  AVAILABLE: 'success',
  UNAVAILABLE: 'danger',
};

export function statusTone(status: string | null | undefined): StatusTone {
  return STATUS_TONES[status ?? ''] ?? 'neutral';
}
