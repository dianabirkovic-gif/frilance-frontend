import { useQuery } from "@tanstack/react-query";
import { getSubscription, subscriptionQueryKey } from "../api/billing";

/**
 * The signed-in user's plan and trial. Shared rather than page-owned because
 * two levels read it: `PlanPage` and `AppShell` (which passes the trial pill
 * down to the presentational `Sidebar`). Both use the same key, so the shell's
 * pill updates the moment a review's response lands in the cache.
 */
export function useSubscription() {
  return useQuery({
    queryKey: subscriptionQueryKey,
    queryFn: getSubscription,
  });
}
