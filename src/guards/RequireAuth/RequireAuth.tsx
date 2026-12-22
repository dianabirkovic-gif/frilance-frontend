import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // The bare address is where new people arrive: show them what Vedy is. Anything deeper is
    // someone who has an account and lost their session, so they go to sign in.
    return <Navigate to={location.pathname === "/" ? "/welcome" : "/login"} replace />;
  }

  return <>{children}</>;
}
