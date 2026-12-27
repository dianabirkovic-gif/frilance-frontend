import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { savedCabinets } from "../../config/clientCabinets";
import { IS_NATIVE_APP } from "../../config/platform";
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
    // The iPhone app has no front page: whoever opened it came to work, so it opens on sign-in —
    // or, for a client who signed in with their cabinet link, straight on that cabinet.
    if (IS_NATIVE_APP && location.pathname === "/") {
      const [cabinet] = savedCabinets();
      if (cabinet) return <Navigate to={`/portal/${encodeURIComponent(cabinet.token)}`} replace />;
    }
    const showFront = location.pathname === "/" && SHOW_FRONT_PAGE && !IS_NATIVE_APP;
    return <Navigate to={showFront ? "/welcome" : "/login"} replace />;
  }

  return <>{children}</>;
}
