import { apiRequest } from "./client";

/**
 * «Видалити акаунт» (Apple's guideline 5.1.1(v) for the iPhone app, §9 of the terms). The password
 * is asked again. 204 on success: the account is closed at once and purged 30 days later. A wrong
 * password is a 400 with code `WRONG_PASSWORD`.
 *
 * An agency owner or a freelancer deletes the whole workspace (team and client cabinets close
 * with it); a team member deletes only their own account.
 */
export function deleteAccount(password: string): Promise<void> {
  return apiRequest<void>("/account/delete", { method: "POST", body: { password } });
}
