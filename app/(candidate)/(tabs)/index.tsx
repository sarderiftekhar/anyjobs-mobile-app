import { useState, useCallback, useRef, useMemo } from "react";
import {
  View,
  Text,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import BottomSheet from "@gorhom/bottom-sheet";
import { useAuthStore } from "../../../src/stores/authStore";
import { useJobSearch, useSaveJob, useUnsaveJob } from "../../../src/hooks/useJobs";
import { useUnreadNotificationCount } from "../../../src/hooks/useNotifications";
import { useCandidateTabBar } from "../../../src/hooks/useCandidateTabBar";
import { SearchBar, LocationInput, GradientHero } from "../../../src/components/ui";
import { JobCard, FilterModal } from "../../../src/components/job";
import { LoadingSpinner, EmptyState } from "../../../src/components/ui";
import { PressableScale } from "../../../src/components/animation/PressableScale";
import { enterFade } from "../../../src/components/animation/entrance";
import type { Job, JobFilters, WorkArrangement } from "../../../src/types/job";
import { colors, gradients } from "../../../src/theme/colors";
import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";

const QUICK_FILTERS: {
  label: string;
  key: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  value: Partial<JobFilters>;
}[] = [
  { label: "Remote", key: "remote", icon: "globe-outline", value: { work_arrangements: ["remote"] } },
  { label: "Full Time", key: "full-time", icon: "briefcase-outline", value: { job_types: ["full-time"] } },
  { label: "Part Time", key: "part-time", icon: "time-outline", value: { job_types: ["part-time"] } },
  { label: "Contract", key: "contract", icon: "document-text-outline", value: { job_types: ["contract"] } },
];

export default function JobFeedScreen() {
  const insets = useSafeAreaInsets();
  const tabBar = useCandidateTabBar();
  const user = useAuthStore((s) => s.user);
  const filterSheetRef = useRef<BottomSheet>(null) as React.RefObject<BottomSheet>;

  // Scroll offset for the hero's pull-down stretch.
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  // Light status bar icons over the dark hero while this tab is focused.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, [])
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [filters, setFilters] = useState<JobFilters>({});
  const [activeQuickFilter, setActiveQuickFilter] = useState<string | null>(null);

  // Combine search + filters
  const queryFilters = useMemo<JobFilters>(
    () => ({
      ...filters,
      q: searchQuery || undefined,
      location: locationQuery || undefined,
      per_page: 15,
    }),
    [filters, searchQuery, locationQuery]
  );

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useJobSearch(queryFilters);

  const saveJob = useSaveJob();
  const unsaveJob = useUnsaveJob();
  const { data: unreadCount } = useUnreadNotificationCount();

  const jobs = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data]
  );

  const handleSaveToggle = useCallback(
    (jobId: number, isSaved: boolean) => {
      if (isSaved) unsaveJob.mutate(jobId);
      else saveJob.mutate(jobId);
    },
    [saveJob, unsaveJob]
  );

  const handleQuickFilter = (key: string, value: Partial<JobFilters>) => {
    if (activeQuickFilter === key) {
      setActiveQuickFilter(null);
      setFilters({});
    } else {
      setActiveQuickFilter(key);
      setFilters(value);
    }
  };

  const handleApplyFilters = (newFilters: JobFilters) => {
    setFilters(newFilters);
    setActiveQuickFilter(null);
  };

  const hasActiveSearch =
    !!searchQuery ||
    !!locationQuery ||
    !!filters.job_types?.length ||
    !!filters.work_arrangements?.length ||
    filters.salary_min != null ||
    filters.salary_max != null;

  // Opens the alert editor pre-filled with what's being searched right now.
  // Search uses "full-time"/"on-site"; alerts use "full_time"/"on_site".
  const createAlertFromSearch = () => {
    const toAlertValue = (v: string) => v.replace(/-/g, "_");
    const params: Record<string, string> = {};
    if (searchQuery) params.keywords = searchQuery;
    if (locationQuery) params.location = locationQuery;
    if (filters.job_types?.length) params.job_types = filters.job_types.map(toAlertValue).join(",");
    if (filters.work_arrangements?.length)
      params.work_arrangements = filters.work_arrangements.map(toAlertValue).join(",");
    if (filters.salary_min != null) params.salary_min = String(filters.salary_min);
    if (filters.salary_max != null) params.salary_max = String(filters.salary_max);
    if (hasActiveSearch) {
      params.name = [searchQuery || "Jobs", locationQuery && `in ${locationQuery}`]
        .filter(Boolean)
        .join(" ");
    }
    router.push({ pathname: "/(candidate)/job-alerts/[id]", params: { id: "new", ...params } });
  };

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  };

  const renderFooter = () => {
    if (!isFetchingNextPage) return null;
    return (
      <View className="py-4">
        <ActivityIndicator size="small" color={colors.primary.DEFAULT} />
      </View>
    );
  };

  // The whole header (greeting, search, chips, section title) scrolls with the
  // job list, so on short phones the list isn't squeezed under a fixed block.
  // The FlatList stays mounted in every state (loading / error / empty go in
  // ListEmptyComponent) so the search field keeps focus while typing.
  const listHeader = (
    <>
          {/* Gradient hero: greeting, search, location, quick filters */}
          <GradientHero scrollY={scrollY} style={[hs.hero, { paddingTop: insets.top + 16 }]}>
            <View style={hs.headerRow}>
              <View style={{ flex: 1 }}>
                <RevealText style={hs.subtitle} text="Welcome back" accessibilityRole="text" />
                <RevealText style={hs.name} text={user?.first_name ?? "there"} delay={260} />
              </View>
              <PressableScale
                style={hs.notifBtn}
                onPress={() => router.push("/(candidate)/notifications")}
                scaleTo={0.9}
                accessibilityRole="button"
                accessibilityLabel="Notifications"
              >
                <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
                {(unreadCount ?? 0) > 0 && (
                  <View style={hs.notifBadge}>
                    <Text style={hs.notifBadgeText}>
                      {unreadCount! > 9 ? "9+" : unreadCount}
                    </Text>
                  </View>
                )}
              </PressableScale>
            </View>

            {/* Search — zIndex above location so its dropdown overlays the field below */}
            <View style={{ marginTop: 22, zIndex: 200, position: "relative" }}>
              <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search jobs, skills, companies..."
                onFilterPress={() => filterSheetRef.current?.expand()}
                onSelectSuggestion={(label) => setSearchQuery(label)}
              />
            </View>

            {/* Location — zIndex higher than chips so dropdown overlaps them */}
            <View style={{ marginTop: 10, zIndex: 100, position: "relative" }}>
              <LocationInput
                value={locationQuery}
                onSelect={setLocationQuery}
                placeholder="City, region, or country..."
                compact
              />
            </View>

            {/* Quick filter chips — lower zIndex so location dropdown appears above */}
            <View style={[hs.chipsRow, { zIndex: 1, position: "relative" }]}>
              {QUICK_FILTERS.map((f, i) => {
                const active = activeQuickFilter === f.key;
                return (
                  <WaveItem key={f.key} index={i} delay={360}>
                  <PressableScale
                    style={[hs.chip, active ? hs.chipActive : hs.chipInactive]}
                    onPress={() => handleQuickFilter(f.key, f.value)}
                    activeOpacity={0.85}
                    scaleTo={0.95}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Ionicons
                      name={f.icon}
                      size={14}
                      color={active ? colors.primary.DEFAULT : "#FFFFFF"}
                    />
                    <Text style={[hs.chipText, active ? hs.chipTextActive : hs.chipTextInactive]}>
                      {f.label}
                    </Text>
                  </PressableScale>
                  </WaveItem>
                );
              })}
            </View>
          </GradientHero>

          {/* Job alerts: save the current search as an alert, or manage alerts */}
          <View style={hs.alertWrap}>
            <PressableScale
              onPress={createAlertFromSearch}
              scaleTo={0.97}
              accessibilityRole="button"
              accessibilityHint="Opens a new job alert filled in from your current search"
            >
              <LinearGradient
                colors={gradients.ctaSoft}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={hs.alertCard}
              >
                <LinearGradient
                  colors={gradients.cta}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={hs.alertIcon}
                >
                  <Ionicons name="notifications" size={18} color="#FFFFFF" />
                </LinearGradient>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={hs.alertBtnText}>
                    {hasActiveSearch ? "Create alert for this search" : "Create job alert"}
                  </Text>
                  <PressableScale
                    onPress={() => router.push("/(candidate)/job-alerts")}
                    scaleTo={0.95}
                    accessibilityRole="button"
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={{ alignSelf: "flex-start" }}
                  >
                    <Text style={hs.manageAlerts}>Manage alerts</Text>
                  </PressableScale>
                </View>
                <View style={hs.alertArrow}>
                  <Ionicons name="add" size={18} color={colors.primary.DEFAULT} />
                </View>
              </LinearGradient>
            </PressableScale>
          </View>

          {/* Section header */}
          <View style={hs.sectionHeader}>
            <View style={{ flexDirection: "row", alignItems: "center", flexShrink: 1 }}>
              <Ionicons
                name={searchQuery ? "search" : "sparkles"}
                size={18}
                color={colors.violet.DEFAULT}
              />
              <Text style={hs.sectionTitle} numberOfLines={1}>
                {searchQuery ? "Search Results" : "Recommended for you"}
              </Text>
            </View>
            {jobs.length > 0 && (
              <Animated.View entering={enterFade(0, 220)} style={hs.countPill}>
                <Text style={hs.jobCount}>{data?.pages[0]?.meta.total ?? 0} jobs</Text>
              </Animated.View>
            )}
          </View>
    </>
  );

  const listEmpty = isLoading ? (
    <View style={{ paddingVertical: 48 }}>
      <LoadingSpinner message="Finding jobs..." />
    </View>
  ) : isError ? (
    <EmptyState
      icon="alert-circle-outline"
      title="Something went wrong"
      description="We couldn't load jobs. Please try again."
      actionTitle="Retry"
      onAction={() => refetch()}
    />
  ) : (
    <EmptyState
      icon="search-outline"
      title="No Jobs Found"
      description="Try adjusting your search or filters to find more opportunities."
      actionTitle="Clear Filters"
      onAction={() => {
        setFilters({});
        setSearchQuery("");
        setLocationQuery("");
        setActiveQuickFilter(null);
      }}
    />
  );

  return (
    <View style={hs.container}>
      <Animated.FlatList
        data={isLoading || isError ? [] : jobs}
        renderItem={({ item, index }: { item: Job; index: number }) => (
          <View style={{ paddingHorizontal: 20 }}>
            <JobCard
              job={item}
              index={index}
              onSaveToggle={handleSaveToggle}
            />
          </View>
        )}
        keyExtractor={(item: Job) => item.id.toString()}
        onScroll={onScroll}
        scrollEventThrottle={16}
        ListHeaderComponent={listHeader}
        // Lets the search/location suggestions draw over the first job cards.
        ListHeaderComponentStyle={{ zIndex: 10 }}
        ListEmptyComponent={listEmpty}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: tabBar.height + 20, backgroundColor: colors.background }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            tintColor={colors.primary.DEFAULT}
          />
        }
      />

      {/* Filter modal */}
      <FilterModal
        bottomSheetRef={filterSheetRef}
        filters={queryFilters}
        onApply={handleApplyFilters}
        resultCount={data?.pages[0]?.meta.total}
        bottomOffset={tabBar.height}
      />
    </View>
  );
}

import { StyleSheet } from "react-native";
import { RevealText } from "../../../src/components/ui/RevealText";
import { WaveItem } from "../../../src/components/animation/WaveItem";

const hs = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    zIndex: 1000,
    position: "relative",
    overflow: "visible",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.75)",
    fontWeight: "500",
  },
  name: {
    fontSize: 28,
    fontWeight: "800",
    color: "#FFFFFF",
    marginTop: 2,
    letterSpacing: -0.4,
  },
  notifBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(0,0,0,0.2)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  notifBadge: {
    position: "absolute",
    right: -2,
    top: -2,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.brand.navy,
  },
  notifBadgeText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 16,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  chipActive: {
    backgroundColor: "#FFFFFF",
  },
  chipInactive: {
    backgroundColor: "rgba(0,0,0,0.2)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  chipTextActive: {
    color: colors.primary.DEFAULT,
  },
  chipTextInactive: {
    color: "#FFFFFF",
  },
  alertWrap: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  alertCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(124,58,237,0.15)",
  },
  alertIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  alertBtnText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: colors.ink.DEFAULT,
  },
  manageAlerts: {
    marginTop: 2,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.violet.DEFAULT,
  },
  alertArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
    paddingTop: 22,
    zIndex: 1,
    position: "relative",
  },
  sectionTitle: {
    marginLeft: 8,
    fontSize: 19,
    fontWeight: "800",
    color: colors.ink.DEFAULT,
    letterSpacing: -0.3,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.primary.light,
  },
  jobCount: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary.DEFAULT,
  },
});
