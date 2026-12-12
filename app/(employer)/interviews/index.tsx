import { useState, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  RefreshControl,
  FlatList,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Card, Badge, LoadingSpinner, EmptyState, GradientHero } from "../../../src/components/ui";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";
import { useInterviews } from "../../../src/hooks/useInterviews";
import type {
  Interview,
  InterviewFilter,
  InterviewStatus,
} from "../../../src/types/interview";

const FILTERS: { key: InterviewFilter; label: string }[] = [
  { key: "upcoming", label: "Upcoming" },
  { key: "today", label: "Today" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
];

const statusVariant = (s: InterviewStatus) =>
  s === "completed"
    ? ("success" as const)
    : s === "cancelled" || s === "no_show"
      ? ("danger" as const)
      : s === "in_progress"
        ? ("warning" as const)
        : ("info" as const);

const typeIcon = (t: Interview["type"]) =>
  t === "video" ? "videocam-outline" : t === "phone" ? "call-outline" : "location-outline";

export default function InterviewsListScreen() {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<InterviewFilter>("upcoming");
  useLightStatusBar();
  const { data, isLoading, refetch, isRefetching } = useInterviews(filter);

  const interviews = useMemo(() => data ?? [], [data]);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {/* Header + filter chips on the gradient hero */}
      <View style={{ marginTop: -insets.top }}>
        <GradientHero radius={28} style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 18 }}>
          <View className="flex-row items-center justify-between">
            <TouchableOpacity
              onPress={() => router.back()}
              className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push("/(employer)/interviews/schedule")}
              className="flex-row items-center rounded-full bg-white px-3.5 py-2"
            >
              <Ionicons name="add" size={16} color={colors.violet.DEFAULT} />
              <Text className="ml-1 text-xs font-bold text-violet">Schedule</Text>
            </TouchableOpacity>
          </View>
          <Text className="mt-4 text-[26px] font-extrabold text-white" style={{ letterSpacing: -0.4 }}>
            Interviews
          </Text>

          {/* Filter chips */}
          <View className="mt-4 flex-row flex-wrap gap-2">
            {FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <TouchableOpacity
                  key={f.key}
                  onPress={() => setFilter(f.key)}
                  className={`rounded-full px-4 py-2 ${
                    active ? "bg-white" : "border border-white/20 bg-black/20"
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${active ? "text-primary" : "text-white"}`}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </GradientHero>
      </View>

      {/* List */}
      {isLoading ? (
        <LoadingSpinner fullScreen />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="No interviews"
          description={`No ${filter} interviews to show.`}
          actionTitle="Schedule one"
          onAction={() => router.push("/(employer)/interviews/schedule")}
        />
      ) : (
        <FlatList
          data={interviews}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.primary.DEFAULT} />
          }
          renderItem={({ item }) => <InterviewRow interview={item} />}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        />
      )}
    </View>
  );
}

function InterviewRow({ interview }: { interview: Interview }) {
  const dt = new Date(interview.scheduled_at);
  const dateLabel = !isNaN(dt.getTime())
    ? dt.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

  return (
    <TouchableOpacity
      onPress={() => router.push(`/(employer)/interviews/${interview.id}`)}
      activeOpacity={0.85}
    >
      <Card animated={false} variant="elevated">
        <View className="flex-row items-start">
          <LinearGradient
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", marginRight: 12 }}
          >
            <Ionicons name={typeIcon(interview.type) as any} size={20} color="#FFFFFF" />
          </LinearGradient>
          <View className="flex-1">
            <View className="flex-row items-center justify-between">
              <Text className="flex-1 text-sm font-semibold text-ink" numberOfLines={1}>
                {interview.candidate?.name ?? interview.title ?? "Interview"}
              </Text>
              <Badge text={interview.status.replace("_", " ")} variant={statusVariant(interview.status)} />
            </View>
            <Text className="mt-0.5 text-xs text-ink-muted" numberOfLines={1}>
              {interview.job?.title ?? `Job #${interview.job_id}`}
            </Text>
            <View className="mt-2 flex-row flex-wrap items-center">
              <View className="flex-row items-center rounded-lg bg-violet-light px-2 py-0.5">
                <Ionicons name="time" size={11} color={colors.violet.DEFAULT} />
                <Text className="ml-1 text-[11px] font-semibold text-violet">{dateLabel}</Text>
              </View>
              <Text className="ml-2 text-[11px] text-ink-muted capitalize">
                · {interview.type}
              </Text>
              {interview.duration_minutes ? (
                <Text className="ml-2 text-[11px] text-ink-muted">
                  · {interview.duration_minutes} min
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}
