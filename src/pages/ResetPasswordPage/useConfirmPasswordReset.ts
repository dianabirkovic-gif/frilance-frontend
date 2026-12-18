import { useMutation } from "@tanstack/react-query";
import { confirmPasswordReset, type PasswordResetConfirmRequest } from "../../api/auth";

/** `POST /auth/password-reset/confirm` — public, no cache to invalidate. */
export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: (request: PasswordResetConfirmRequest) => confirmPasswordReset(request),
  });
}
