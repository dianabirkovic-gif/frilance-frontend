import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitFeedback, subscriptionQueryKey, type FeedbackRequest } from "../../api/billing";
import { useSubscription } from "../../hooks/useSubscription";

/** «Тариф»: the plan and trial the server reports for the signed-in user. */
export function usePlan() {
  return useSubscription();
}

/**
 * `POST /billing/feedback`. The response is the subscription after the review,
 * so it replaces the cached one directly — no refetch, and the sidebar's trial
 * pill (same key) catches up in the same render.
 */
export function useSubmitReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: FeedbackRequest) => submitFeedback(request),
    onSuccess: (subscription) => {
      queryClient.setQueryData(subscriptionQueryKey, subscription);
    },
  });
}
