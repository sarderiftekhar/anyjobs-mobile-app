import { View, Text, FlatList, TouchableOpacity, RefreshControl } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { resumeAlertsApi } from "../../../../src/api/resumeAlerts";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  LoadingSpinner,
} from "../../../../src/components/ui";
import type { TalentListItem } from "../../../../src/types/talent";
import { ScreenHeader } from "../../../../src/components/form";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../../src/theme/colors";

export default function ResumeAlertMatchesScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const alertId = Number(id);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["employer", "resume-alerts", "matches", alertId],
    queryFn: () => resumeAlertsApi.getMatches(alertId),
    enabled: Number.isFinite(alertId),
  });

  const matches = data ?? [];

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title="Matching candidates" />

      {isLoading ? (
        <LoadingSpinner fullScreen />
      ) : matches.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No matches yet"
          description="No candidate profiles match this alert right now. New matches will appear as candidates update their profiles."
        />
      ) : (
        <FlatList
          data={matches}
          keyExtractor={(c) => String(c.id)}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => refetch()}
              tintColor={colors.primary.DEFAULT}
            />
          }
          renderItem={({ item }) => <MatchRow item={item} />}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        />
      )}
    </View>
  );
}

function MatchRow({ item }: { item: TalentListItem }) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => router.push(`/(employer)/talent/${item.id}`)}
    >
      <Card variant="elevated">
        <View className="flex-row items-center">
          <LinearGradient
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: 999, padding: 2 }}
          >
            <View className="rounded-full bg-white p-0.5">
              <Avatar name={item.name} uri={item.avatar ?? undefined} size="md" />
            </View>
          </LinearGradient>
          <View className="ml-3 flex-1">
            <View className="flex-row items-center">
              <Text
                className="flex-1 text-sm font-semibold text-ink"
                numberOfLines={1}
              >
                {item.name}
              </Text>
              {item.open_to_work ? (
                <Badge text="Open" variant="success" />
              ) : null}
            </View>
            <Text className="text-xs text-ink-muted" numberOfLines={1}>
              {item.professional_title || "Candidate"}
            </Text>
            {item.location ? (
              <View className="mt-1.5 flex-row self-start items-center rounded-lg bg-primary/10 px-2 py-0.5">
                <Ionicons name="location" size={11} color={colors.primary.DEFAULT} />
                <Text className="ml-1 text-[11px] font-semibold text-primary">
                  {item.location}
                </Text>
              </View>
            ) : null}
          </View>
          <View className="ml-2 h-8 w-8 items-center justify-center rounded-full bg-violet-light">
            <Ionicons name="chevron-forward" size={16} color={colors.violet.DEFAULT} />
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}
