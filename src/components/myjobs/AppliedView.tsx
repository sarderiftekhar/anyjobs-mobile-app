import { useState, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from "react-native";
import Animated from "react-native-reanimated";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApplications } from "../../hooks/useApplications";
import { ApplicationCard } from "../../components/application";
import { EmptyState, LoadingSpinner } from "../../components/ui";
import { applicationsApi } from "../../api/applications";
import { PressableScale } from "../../components/animation/PressableScale";
import { listItemEntering } from "../../components/animation/entrance";
import { useCandidateTabBar } from "../../hooks/useCandidateTabBar";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../theme/colors";
import { shadows } from "../../theme/shadows";

function MessageButton({ id }: { id: number }) {
  const [loading, setLoading] = useState(false);
  const open = async () => {
    setLoading(true);
    try {
      const conv = await applicationsApi.conversation(id);
      router.push(`/(candidate)/chat/${conv.conversation_id}`);
    } catch {
      Alert.alert("Unavailable", "Messaging isn't available for this application yet.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <PressableScale
      onPress={open}
      className="mb-5 -mt-1 ml-2 flex-row items-center self-start rounded-full border border-violet/20 bg-violet-light px-3.5 py-2"
      scaleTo={0.95}
      accessibilityRole="button"
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.violet.DEFAULT} />
      ) : (
        <Ionicons name="chatbubble-ellipses-outline" size={14} color={colors.violet.DEFAULT} />
      )}
      <Text className="ml-1.5 text-xs font-semibold text-violet">Message employer</Text>
    </PressableScale>
  );
}

const STATUS_TABS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "interviewed", label: "Interview" },
  { key: "offered", label: "Offered" },
  { key: "rejected", label: "Rejected" },
];

/** Applied segment of My Jobs: applications with status filters. */
export function AppliedView() {
  const tabBar = useCandidateTabBar();
  const [activeTab, setActiveTab] = useState("all");

  const statusFilter = activeTab === "all" ? undefined : activeTab;

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    refetch,
    isRefetching,
  } = useApplications(statusFilter);

  const applications = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data]
  );

  const totalCount = data?.pages[0]?.meta.total ?? 0;

  return (
    <View className="flex-1 bg-background">
      {/* Status filters */}
      <View className="pb-2 pt-3">
        <FlatList
          horizontal
          data={STATUS_TABS}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          renderItem={({ item }) => {
            const active = activeTab === item.key;
            const label = (
              <Text className={`text-sm font-semibold ${active ? "text-white" : "text-ink-soft"}`}>
                {item.label}
                {item.key === "all" && totalCount > 0 ? ` (${totalCount})` : ""}
              </Text>
            );
            return (
              <PressableScale
                onPress={() => setActiveTab(item.key)}
                scaleTo={0.95}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                {active ? (
                  <LinearGradient
                    colors={gradients.cta}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[{ borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 }, shadows.brand]}
                  >
                    {label}
                  </LinearGradient>
                ) : (
                  <View className="rounded-full border border-border bg-white px-4 py-2">{label}</View>
                )}
              </PressableScale>
            );
          }}
          keyExtractor={(item) => item.key}
        />
      </View>

      {/* Application list */}
      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon="document-text-outline"
          title="No Applications Yet"
          description={
            activeTab === "all"
              ? "Start applying to jobs and track your progress here."
              : `No ${activeTab} applications found.`
          }
          actionTitle="Browse Jobs"
        />
      ) : (
        <FlatList
          data={applications}
          renderItem={({ item, index }) => (
            // Card and its message chip enter together (mount-only, staggered).
            <Animated.View entering={listItemEntering(index)}>
              <ApplicationCard application={item} index={index} animated={false} />
              <MessageButton id={item.id} />
            </Animated.View>
          )}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16, paddingBottom: tabBar.height + 16 }}
          showsVerticalScrollIndicator={false}
          onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator size="small" color={colors.primary.DEFAULT} className="py-4" />
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => refetch()}
              tintColor={colors.primary.DEFAULT}
            />
          }
        />
      )}
    </View>
  );
}
