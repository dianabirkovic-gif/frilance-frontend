import { apiRequest } from "./client";

export type EventKind = "ZOOM" | "SHOOT" | "MEETING" | "OTHER";

export interface NewEvent {
  title: string;
  kind: EventKind;
  /** `YYYY-MM-DD`. */
  date: string;
  /** `HH:mm`, or null for no set time. */
  time: string | null;
  clientId: string | null;
}

/** «+» → «Подія»: a Zoom call, a shoot, a meeting. It shows in «Реєстр подій» and «На сьогодні». */
export function createEvent(event: NewEvent): Promise<{ id: string }> {
  return apiRequest<{ id: string }>("/events", { method: "POST", body: event });
}

/** Only the one who added it, or the owner. */
export function deleteEvent(id: string): Promise<void> {
  return apiRequest<void>(`/events/${id}`, { method: "DELETE" });
}
