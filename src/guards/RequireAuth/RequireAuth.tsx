import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

/**
 * Signed-out visitors to the bare address see the front page (/welcome); any other
 * protected address still sends them to sign in. Turned on with the owner's yes, Dec 23.
 */
export const SHOW_FRONT_PAGE = true;

export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // The bare address is where new people arrive: show them what Vedy is. Anything deeper is
    // someone who has an account and lost their session, so they go to sign in.
    return <Navigate to={location.pathname === "/" && SHOW_FRONT_PAGE ? "/welcome" : "/login"} replace />;
  }

  return <>{children}</>;
}
