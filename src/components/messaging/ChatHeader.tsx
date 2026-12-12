import { View, Text, TouchableOpacity } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { messagesApi } from "../../api/messages";
import { Avatar } from "../ui/Avatar";
import { useUserSafety } from "../safety/useUserSafety";
import { GradientHero } from "../ui/GradientHero";
import { useLightStatusBar } from "../../hooks/useLightStatusBar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Chat header: the other person's name and job, plus Report / Block.
 * Reads the conversation list both Messages tabs already load (same query
 * key), so opening a chat from the inbox costs no extra request.
 */
export function ChatHeader({ conversationId }: { conversationId: number }) {
  const insets = useSafeAreaInsets();
  useLightStatusBar();
  const { data } = useQuery({
    queryKey: ["messages", "conversations"],
    queryFn: () => messagesApi.getConversations().then((r) => r.data),
  });
  const conversation = data?.data?.find((c) => c.id === conversationId);
  const participant = conversation?.participant;

  const safety = useUserSafety(participant, {
    // A blocked conversation disappears from the inbox, so leave it.
    onBlocked: () => (router.canGoBack() ? router.back() : undefined),
  });

  return (
    // Pulls up under the status bar (the screens pad by the top inset).
    <GradientHero
      radius={24}
      style={{ marginTop: -insets.top, paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 14 }}
    >
      <View className="flex-row items-center">
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Back"
          className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View className="ml-3 rounded-full border-2 border-white/30">
          <Avatar name={participant?.name ?? "?"} uri={participant?.avatar_url} size="sm" />
        </View>
        <View className="ml-2.5 flex-1">
          <Text className="text-base font-bold text-white" numberOfLines={1}>
            {participant?.name ?? "Conversation"}
          </Text>
          {conversation?.job_title ? (
            <Text className="text-xs text-white/75" numberOfLines={1}>
              {conversation.job_title}
            </Text>
          ) : null}
        </View>
        {participant ? (
          <TouchableOpacity
            onPress={safety.openMenu}
            className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
            accessibilityLabel={`Report or block ${participant.name}`}
          >
            <Ionicons name="ellipsis-vertical" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        ) : null}
      </View>
      {safety.element}
    </GradientHero>
  );
}
