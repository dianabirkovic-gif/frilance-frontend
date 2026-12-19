import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deactivateTeamMember, reactivateTeamMember } from "../../api/team";

/**
 * «Виключити працівника» and its undo. Both change more than the roster: client staffing, the
 * home screen's workload card and every member picker, so every cached query is refreshed.
 */
export function useDeactivateTeamMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, replacementUserId }: { id: string; replacementUserId: string | null }) =>
      deactivateTeamMember(id, replacementUserId),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useReactivateTeamMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reactivateTeamMember,
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
