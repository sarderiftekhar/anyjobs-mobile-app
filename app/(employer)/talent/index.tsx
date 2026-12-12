import { useState, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useInfiniteQuery } from "@tanstack/react-query";
import { talentApi } from "../../../src/api/talent";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  LoadingSpinner,
  SearchBar,
} from "../../../src/components/ui";
import type { TalentListItem, TalentSearchFilters } from "../../../src/types/talent";
import { GradientHero } from "../../../src/components/ui";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";

const EXPERIENCE_FILTERS: { key: string; label: string }[] = [
  { key: "entry", label: "Entry" },
  { key: "mid", label: "Mid" },
  { key: "senior", label: "Senior" },
  { key: "lead", label: "Lead" },
  { key: "executive", label: "Exec" },
];

function TalentCard({ candidate }: { candidate: TalentListItem }) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => router.push(`/(employer)/talent/${candidate.id}`)}
      className="mb-3"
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
              <Avatar
                name={candidate.name}
                uri={candidate.avatar ?? undefined}
                size="lg"
              />
            </View>
          </LinearGradient>
          <View className="ml-3 flex-1">
            <View className="flex-row items-center">
              <Text
                className="flex-1 text-base font-semibold text-ink"
                numberOfLines={1}
              >
                {candidate.name}
              </Text>
              {candidate.open_to_work && (
                <View className="ml-1 h-2 w-2 rounded-full bg-success" />
              )}
            </View>
            <Text className="text-sm text-ink-muted" numberOfLines={1}>
              {candidate.professional_title}
            </Text>
            {candidate.location ? (
              <View className="mt-1.5 flex-row self-start items-center rounded-lg bg-primary/10 px-2 py-0.5">
                <Ionicons name="location" size={11} color={colors.primary.DEFAULT} />
                <Text className="ml-1 text-[11px] font-semibold text-primary">
                  {candidate.location}
                </Text>
              </View>
            ) : null}
          </View>
          {typeof candidate.match_score === "number" && (
            <LinearGradient
              colors={gradients.cta}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ alignItems: "center", borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}
            >
              <Ionicons name="sparkles" size={12} color="#FFFFFF" />
              <Text className="text-sm font-extrabold text-white">
                {candidate.match_score}%
              </Text>
            </LinearGradient>
          )}
        </View>

        {candidate.skills?.length > 0 && (
          <View className="mt-3 flex-row flex-wrap gap-1">
            {candidate.skills.slice(0, 5).map((s) => (
              <Badge key={s} text={s} variant="primary" />
            ))}
          </View>
        )}

        <View className="mt-3 flex-row items-center justify-between border-t border-border pt-3">
          <Text className="text-xs font-semibold text-ink-soft">
            {candidate.years_experience
              ? `${candidate.years_experience} yrs exp`
              : "Experience: N/A"}
          </Text>
          {candidate.has_cv && (
            <View className="flex-row items-center rounded-full bg-violet-light px-2.5 py-1">
              <Ionicons name="document-text" size={12} color={colors.violet.DEFAULT} />
              <Text className="ml-1 text-xs font-bold text-violet">CV</Text>
            </View>
          )}
        </View>
      </Card>
    </TouchableOpacity>
  );
}

export default function TalentListScreen() {
  const insets = useSafeAreaInsets();
  const [keywords, setKeywords] = useState("");
  const [activeExp, setActiveExp] = useState<string | null>(null);
  const [availableOnly, setAvailableOnly] = useState(false);
  useLightStatusBar();

  const filters = useMemo<TalentSearchFilters>(
    () => ({
      keywords: keywords || undefined,
      experience_levels: activeExp ? [activeExp] : undefined,
      available: availableOnly ? true : undefined,
      per_page: 20,
    }),
    [keywords, activeExp, availableOnly]
  );

  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["talent", filters],
    queryFn: ({ pageParam = 1 }) =>
      talentApi.search({ ...filters, page: pageParam as number }),
    getNextPageParam: (last) =>
      last.pagination.current_page < last.pagination.last_page
        ? last.pagination.current_page + 1
        : undefined,
    initialPageParam: 1,
  });

  const candidates = useMemo(
    () => data?.pages.flatMap((p) => p.candidates) ?? [],
    [data]
  );
  const total = data?.pages[0]?.pagination.total ?? 0;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View style={{ marginTop: -insets.top, zIndex: 10 }}>
      <GradientHero radius={28} style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 16, zIndex: 10 }}>
        <View className="mb-4 flex-row items-center justify-between">
          <TouchableOpacity
            className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
            onPress={() => router.push("/(employer)/resume-alerts")}
          >
            <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <Text className="mb-4 text-[26px] font-extrabold text-white" style={{ letterSpacing: -0.4 }}>
          Browse Talent
        </Text>

        <SearchBar
          value={keywords}
          onChangeText={setKeywords}
          placeholder="Search skills, titles, keywords..."
        />

        {/* Filters row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingTop: 10 }}
        >
          <TouchableOpacity
            onPress={() => setAvailableOnly((v) => !v)}
            className={`rounded-full px-3.5 py-2 ${
              availableOnly ? "bg-white" : "border border-white/20 bg-black/20"
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                availableOnly ? "text-primary" : "text-white"
              }`}
            >
              Available now
            </Text>
          </TouchableOpacity>
          {EXPERIENCE_FILTERS.map((f) => (
            <TouchableOpacity
              key={f.key}
              onPress={() =>
                setActiveExp((prev) => (prev === f.key ? null : f.key))
              }
              className={`rounded-full px-3.5 py-2 ${
                activeExp === f.key
                  ? "bg-white"
                  : "border border-white/20 bg-black/20"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  activeExp === f.key ? "text-primary" : "text-white"
                }`}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </GradientHero>
      </View>

      {/* Summary */}
      <View className="flex-row items-center justify-between px-4 pt-4">
        {total > 0 ? (
          <View className="rounded-full bg-primary/10 px-3 py-1">
            <Text className="text-xs font-bold text-primary">{`${total} candidates`}</Text>
          </View>
        ) : null}
      </View>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Searching talent..." />
      ) : isError ? (
        <EmptyState
          icon="alert-circle-outline"
          title="Couldn't load talent"
          description="The talent library could not be reached. Pull to refresh or try again."
          actionTitle="Retry"
          onAction={() => refetch()}
        />
      ) : candidates.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No candidates found"
          description="Try adjusting filters or widening your keyword search."
        />
      ) : (
        <FlatList
          data={candidates}
          renderItem={({ item }) => <TalentCard candidate={item} />}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16, paddingTop: 12 }}
          showsVerticalScrollIndicator={false}
          onEndReached={() =>
            hasNextPage && !isFetchingNextPage && fetchNextPage()
          }
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator size="small" color={colors.primary.DEFAULT} />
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
