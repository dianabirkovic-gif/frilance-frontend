import { apiRequest } from "./client";

/** DECLINED is «Не можемо виконати»: it always comes with the team's reply. */
export type ClientRequestStatus = "NEW" | "IN_PROGRESS" | "DONE" | "DECLINED";

/** Mirrors ClientWorkDtos.ClientRequestDto — a request a client sent from their cabinet. */
export interface ClientRequest {
  id: string;
  clientId: string;
  title: string;
  details: string | null;
  urgent: boolean;
  status: ClientRequestStatus;
  createdAt: string;
  doneAt: string | null;
  /** Who on the client's side sent it, when known. */
  requestedBy?: string | null;
  /** The team's answer, which the client reads in the cabinet and gets in Telegram. */
  reply?: string | null;
  repliedAt?: string | null;
}

/** Mirrors ClientWorkDtos.AgreementDto — «Домовленості»; text is null when nothing is written. */
export interface ClientAgreement {
  text: string | null;
  updatedAt: string | null;
}

export const clientRequestsQueryKey = (clientId: string) => ["clientRequests", clientId] as const;
export const clientAgreementQueryKey = (clientId: string) => ["clientAgreement", clientId] as const;

export function getClientRequests(clientId: string): Promise<ClientRequest[]> {
  return apiRequest<ClientRequest[]>(`/clients/${clientId}/requests`);
}

/** `reply` left out keeps the current answer; a new one is sent to the client. */
export function updateClientRequestStatus(
  id: string,
  status: ClientRequestStatus,
  reply?: string,
): Promise<ClientRequest> {
  return apiRequest<ClientRequest>(`/client-requests/${id}`, {
    method: "PATCH",
    body: reply === undefined ? { status } : { status, reply },
  });
}

export function getClientAgreement(clientId: string): Promise<ClientAgreement> {
  return apiRequest<ClientAgreement>(`/clients/${clientId}/agreement`);
}

/** A blank text clears the block. */
export function saveClientAgreement(clientId: string, text: string): Promise<ClientAgreement> {
  return apiRequest<ClientAgreement>(`/clients/${clientId}/agreement`, {
    method: "PUT",
    body: { text },
  });
}
