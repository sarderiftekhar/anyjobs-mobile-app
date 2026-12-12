import { useCallback, useMemo } from "react";
import { View, Text, FlatList, TouchableOpacity, RefreshControl } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { messagesApi } from "../../../src/api/messages";
import { Avatar, EmptyState, LoadingSpinner } from "../../../src/components/ui";
import { formatDistanceToNow } from "date-fns";
import { useCandidateTabBar } from "../../../src/hooks/useCandidateTabBar";
import { nativeOnly } from "../../../src/components/animation/entrance";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../../../src/components/ui/GradientHero";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";
import { RevealText } from "../../../src/components/ui/RevealText";

export default function MessagesScreen() {
  const insets = useSafeAreaInsets();
  const tabBar = useCandidateTabBar();
  useLightStatusBar();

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
      <GradientHero style={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 22 }}>
        <View className="flex-row items-center justify-between">
          <RevealText
            className="text-[28px] font-extrabold text-white"
            style={{ letterSpacing: -0.4 }}
            text="Messages"
          />
          <TouchableOpacity className="h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/20">
            <Ionicons name="search-outline" size={21} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </GradientHero>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading messages..." />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon="chatbubble-outline"
          title="No Messages"
          description="When you apply to jobs or employers reach out, conversations will appear here."
        />
      ) : (
        <FlatList
          data={conversations}
          renderItem={({ item, index }) => (
            <Animated.View entering={nativeOnly(FadeInDown.duration(350).delay(Math.min(index * 50, 300)))}>
            <TouchableOpacity
              className={`mx-4 mb-2.5 flex-row items-center rounded-3xl border bg-white p-3.5 ${
                item.unread_count > 0 ? "border-violet/25" : "border-border"
              }`}
              style={shadows.card}
              activeOpacity={0.85}
              onPress={() => router.push(`/(candidate)/chat/${item.id}`)}
            >
              <Avatar name={item.participant.name} uri={item.participant.avatar_url} size="md" />
              <View className="ml-3 flex-1">
                <View className="flex-row items-center justify-between">
                  <Text className="mr-2 flex-1 text-[15px] font-bold text-ink" numberOfLines={1}>
                    {item.participant.name}
                  </Text>
                  <Text className="shrink-0 text-[10px] text-ink-muted">
                    {formatDistanceToNow(new Date(item.updated_at), { addSuffix: true })}
                  </Text>
                </View>
                {item.job_title && (
                  <View className="mt-1 self-start flex-row items-center rounded-full bg-violet-light px-2 py-0.5">
                    <Ionicons name="briefcase-outline" size={11} color={colors.violet.DEFAULT} />
                    <Text className="ml-1 text-[11px] font-semibold text-violet" numberOfLines={1}>{item.job_title}</Text>
                  </View>
                )}
                {item.last_message && (
                  <Text className="mt-1 text-sm text-ink-muted" numberOfLines={1}>
                    {item.last_message.text}
                  </Text>
                )}
              </View>
              {item.unread_count > 0 && (
                <LinearGradient
                  colors={gradients.cta}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ marginLeft: 8, height: 22, minWidth: 22, paddingHorizontal: 5, borderRadius: 11, alignItems: "center", justifyContent: "center" }}
                >
                  <Text className="text-[11px] font-bold text-white">{item.unread_count}</Text>
                </LinearGradient>
              )}
            </TouchableOpacity>
            </Animated.View>
          )}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: tabBar.height + 16 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.primary.DEFAULT} />}
        />
      )}
    </View>
  );
}
