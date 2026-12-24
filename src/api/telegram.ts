import { apiRequest } from "./client";

/** Mirrors TelegramService.TelegramStatus on the backend — keep in sync. */
export interface TelegramStatus {
  /** False until the bot's token is set on the server. */
  available: boolean;
  /** This person's Telegram chat gets the notices. */
  connected: boolean;
  /** The bot's t.me page; null until the bot is set up. */
  botUrl: string | null;
  /** The 9:00 plan of the day. */
  morningPlan?: boolean;
  /** A reminder an hour before an event. */
  eventReminders?: boolean;
  /** The owner's 9:00 notice about client payments; null for everyone else. */
  payments?: boolean | null;
  /** The owner's choice: notices about every client (true) or only those she is on; null for everyone else. */
  allClients?: boolean | null;
  /** The owner's notice about what the team does with posts; null for everyone else. */
  teamActivity?: boolean | null;
}

/** Which Telegram messages this person gets besides the clients' answers. */
export interface TelegramNotices {
  morningPlan: boolean;
  eventReminders: boolean;
  payments: boolean | null;
  allClients: boolean | null;
  teamActivity: boolean | null;
}

export const telegramStatusQueryKey = ["telegram", "status"] as const;

export function getTelegramStatus(): Promise<TelegramStatus> {
  return apiRequest<TelegramStatus>("/me/telegram");
}

/** A one-time t.me link: opening it and pressing Start connects this person's chat. */
export function startTelegramLink(): Promise<{ url: string }> {
  return apiRequest<{ url: string }>("/me/telegram/link", { method: "POST" });
}

export function disconnectTelegram(): Promise<TelegramStatus> {
  return apiRequest<TelegramStatus>("/me/telegram", { method: "DELETE" });
}

export function updateTelegramNotices(notices: TelegramNotices): Promise<TelegramStatus> {
  return apiRequest<TelegramStatus>("/me/telegram/notices", { method: "PUT", body: notices });
}
