import { apiRequest } from "./client";

/** Mirrors LegalOwnerController.LegalOwner: the service owner, from the server's settings. */
export interface LegalOwner {
  name: string | null;
  taxId: string | null;
  address: string | null;
}

export function getLegalOwner(): Promise<LegalOwner> {
  return apiRequest<LegalOwner>("/api/v1/legal/owner", { auth: false });
}
