import { useCallback, useMemo } from "react";
import { View, Text, FlatList, TouchableOpacity, RefreshControl } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { messagesApi } from "../../../src/api/messages";
import { Avatar, EmptyState, LoadingSpinner } from "../../../src/components/ui";
import type { Conversation } from "../../../src/types/message";
import { formatDistanceToNow } from "date-fns";
import { LinearGradient } from "expo-linear-gradient";
import { TabHero } from "../../../src/components/employer/TabHero";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";

export default function EmployerMessagesScreen() {
  const insets = useSafeAreaInsets();

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["messages", "conversations"],
    queryFn: () => messagesApi.getConversations().then((r) => r.data),
  });

  // Tab screens stay mounted, so refresh the list whenever the tab is shown
  // (e.g. after starting a new conversation elsewhere).
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const conversations = useMemo(() => data?.data ?? [], [data]);

  return (
    <View className="flex-1 bg-background">
      <TabHero
        title="Messages"
        right={
          <TouchableOpacity className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20">
            <Ionicons name="search-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading messages..." />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon="chatbubble-outline"
          title="No Messages"
          description="Start conversations with candidates to see them here."
        />
      ) : (
        <FlatList
          data={conversations}
          renderItem={({ item }) => (
            <TouchableOpacity
              className="mx-4 mb-2.5 flex-row items-center rounded-2xl border border-border bg-surface px-3.5 py-3"
              style={shadows.card}
              onPress={() => router.push(`/(employer)/chat/${item.id}`)}
            >
              <Avatar name={item.participant.name} uri={item.participant.avatar_url} size="md" />
              <View className="ml-3 flex-1">
                <View className="flex-row items-center justify-between">
                  <Text className="mr-2 flex-1 text-sm font-semibold text-ink" numberOfLines={1}>
                    {item.participant.name}
                  </Text>
                  <Text className="shrink-0 text-[10px] text-ink-muted">
                    {formatDistanceToNow(new Date(item.updated_at), { addSuffix: true })}
                  </Text>
                </View>
                {item.job_title && (
                  <View className="mt-0.5 self-start rounded-md bg-violet-light px-1.5 py-0.5"><Text className="text-[11px] font-semibold text-violet" numberOfLines={1}>{item.job_title}</Text></View>
                )}
                {item.last_message && (
                  <Text className="text-sm text-ink-muted" numberOfLines={1}>
                    {item.last_message.text}
                  </Text>
                )}
              </View>
              {item.unread_count > 0 && (
                <LinearGradient
                  colors={gradients.cta}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ marginLeft: 8, height: 22, minWidth: 22, borderRadius: 11, paddingHorizontal: 5, alignItems: "center", justifyContent: "center" }}
                >
                  <Text className="text-[10px] font-bold text-white">{item.unread_count}</Text>
                </LinearGradient>
              )}
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 16 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.primary.DEFAULT} />}
        />
      )}
    </View>
  );
}
