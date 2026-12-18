import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./useAuth";

/**
 * «Вийти»: ends the session on this device and goes to the sign-in page. The
 * query cache is cleared too, so whoever signs in next on the same browser
 * never sees a frame of the previous account's clients or money.
 */
export function useLogout() {
  const { logout } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useCallback(() => {
    logout();
    queryClient.clear();
    navigate("/login", { replace: true });
  }, [logout, queryClient, navigate]);
}
