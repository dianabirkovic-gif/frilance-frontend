import { useMutation } from "@tanstack/react-query";
import { requestPasswordReset, type PasswordResetRequest } from "../../api/auth";

/** `POST /auth/password-reset/request` — public, no cache to invalidate. */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (request: PasswordResetRequest) => requestPasswordReset(request),
  });
}
