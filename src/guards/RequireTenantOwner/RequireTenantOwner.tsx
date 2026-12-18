import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

/**
 * For screens that belong to whoever owns the account: an agency OWNER or a
 * FREELANCER, never an invited member. Today that is «Налаштування», where the
 * account's sections are switched on and off. The nav hides the item
 * (`tenantOwnerOnly`); this covers a typed URL. Cosmetic — the endpoint
 * rejects a member on its own.
 */
export function RequireTenantOwner({ children }: { children: ReactNode }) {
  const { ownsTenant, isLoadingSession, user } = useAuth();

  if (isLoadingSession && !user) {
    return null;
  }

  if (!ownsTenant) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
