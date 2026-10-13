import { CatalogSpace, MyRequest } from './software-request';

/** Ciclo da solicitação de reserva (RN024). */
export type ReservationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELED' | 'FINISHED';

/** Corpo do cadastro e da edição; solicitante, CA e data da solicitação vêm do token (D06). */
export interface ReservationData {
  spaceId: string;
  usageDate: string;
  startTime: string;
  endTime: string;
}

/** Resposta das ações sobre uma reserva. */
export interface Reservation extends ReservationData {
  id: string;
  requesterProfessorId: string;
  requesterName: string;
  requesterCenterId: string;
  requesterCenterName: string;
  requestDate: string;
  status: ReservationStatus;
  statusLabel: string;
}

/** Reserva na lista unificada de solicitações do usuário (RF042). */
export interface MyReservation extends MyRequest {
  type: 'RESERVATION';
  usageDate: string;
  startTime: string;
  endTime: string;
  status: ReservationStatus;
}

export type ReservationSpace = CatalogSpace;
