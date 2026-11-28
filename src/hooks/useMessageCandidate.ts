import { Alert } from "react-native";
import { router } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { talentApi } from "../api/talent";
import { alertIfUpgradeRequired } from "../lib/apiErrors";

/**
 * Employer → candidate chat. The chat route takes a conversation id, not a
 * user id, so open (or reuse) the conversation first, then navigate to it.
 * Call `.mutate(candidateId)`.
 */
export function useMessageCandidate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (candidateId: number) => talentApi.startConversation(candidateId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["messages", "conversations"] });
      const conversationId = res.data.data?.conversation_id;
      if (conversationId) router.push(`/(employer)/chat/${conversationId}`);
    },
    onError: (err: any) => {
      if (alertIfUpgradeRequired(err)) return;
      // 422: not accepting recruiter messages; 403: blocked.
      const reason = [403, 422].includes(err?.response?.status) ? err.response.data?.message : null;
      Alert.alert("Can't message this candidate", reason ?? "Please try again later.");
    },
  });
}
