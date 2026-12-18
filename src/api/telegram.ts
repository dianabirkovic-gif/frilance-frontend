import { apiRequest } from "./client";

/** Mirrors TelegramService.TelegramStatus on the backend — keep in sync. */
export interface TelegramStatus {
  /** False until the bot's token is set on the server. */
  available: boolean;
  /** This person's Telegram chat gets the notices. */
  connected: boolean;
  /** The bot's t.me page; null until the bot is set up. */
  botUrl: string | null;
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
