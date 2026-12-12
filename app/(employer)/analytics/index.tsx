import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { analyticsApi } from "../../../src/api/analytics";
import { Card, EmptyState, LoadingSpinner, GradientHero, SectionCard } from "../../../src/components/ui";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "../../../src/theme/colors";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";
import type { DashboardAnalytics, TimeSeriesPoint } from "../../../src/types/analytics";

type Range = "7d" | "30d" | "90d";

function StatTile({
  icon,
  label,
  value,
  suffix,
  changePct,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | number;
  suffix?: string;
  changePct?: number;
  color: string;
}) {
  const up = (changePct ?? 0) >= 0;
  return (
    <Card className="flex-1" variant="elevated">
      <View className="flex-row items-center justify-between">
        <LinearGradient
          colors={[color, color]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" }}
        >
          <Ionicons name={icon} size={18} color="#FFFFFF" />
        </LinearGradient>
        {changePct !== undefined && (
          <View className={`flex-row items-center rounded-full px-2 py-0.5 ${up ? "bg-success/10" : "bg-danger/10"}`}>
            <Ionicons
              name={up ? "arrow-up" : "arrow-down"}
              size={12}
              color={up ? "#16A34A" : "#DC2626"}
            />
            <Text className={`ml-0.5 text-xs font-semibold ${up ? "text-green-600" : "text-danger"}`}>
              {Math.abs(changePct).toFixed(1)}%
            </Text>
          </View>
        )}
      </View>
      <Text className="mt-3 text-[26px] font-extrabold text-ink" style={{ letterSpacing: -0.5 }}>
        {value}
        {suffix}
      </Text>
      <Text className="text-xs text-ink-muted">{label}</Text>
    </Card>
  );
}

function BarChart({ data, color = "#0064EC" }: { data: TimeSeriesPoint[]; color?: string }) {
  if (!data || data.length === 0) {
    return (
      <View className="h-32 items-center justify-center">
        <Text className="text-xs text-ink-muted">No data for this range</Text>
      </View>
    );
  }
  const max = Math.max(...data.map((d) => d.value), 1);
  // 90 daily bars with fixed 4pt gaps are wider than the card, which leaves
  // the bars no width at all: drop the gaps on dense ranges.
  return (
    <View className="mt-2">
      <View className={`h-32 flex-row items-end ${data.length > 30 ? "" : "gap-1"}`}>
        {data.map((p, i) => {
          const h = Math.max(4, (p.value / max) * 120);
          return (
            <View key={p.date + i} className="flex-1 items-center">
              <LinearGradient
                colors={[color, color]}
                start={{ x: 0, y: 1 }}
                end={{ x: 0, y: 0 }}
                style={{ height: h, width: "100%", borderRadius: data.length > 30 ? 2 : 6 }}
              />
            </View>
          );
        })}
      </View>
      <View className="mt-1 flex-row justify-between">
        <Text className="text-[10px] text-ink-muted">
          {data[0] ? new Date(data[0].date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : ""}
        </Text>
        <Text className="text-[10px] text-ink-muted">
          {data[data.length - 1]
            ? new Date(data[data.length - 1].date).toLocaleDateString(undefined, { month: "short", day: "numeric" })
            : ""}
        </Text>
      </View>
    </View>
  );
}

export default function AnalyticsDashboardScreen() {
  const insets = useSafeAreaInsets();
  const [range, setRange] = useState<Range>("30d");
  useLightStatusBar();

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["employer", "analytics", "dashboard", range],
    queryFn: () => analyticsApi.getDashboard({ range }).then((r) => r.data.data!),
    retry: false,
  });

  const notAvailable = !!error && !data;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {/* Header + range tabs on the gradient hero */}
      <View style={{ marginTop: -insets.top }}>
        <GradientHero radius={28} style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 18 }}>
          <TouchableOpacity
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <Text className="mt-4 text-[26px] font-extrabold text-white" style={{ letterSpacing: -0.4 }}>Analytics</Text>

          {/* Range tabs */}
          <View className="mt-4 flex-row flex-wrap gap-2">
            {(["7d", "30d", "90d"] as Range[]).map((r) => (
              <TouchableOpacity
                key={r}
                onPress={() => setRange(r)}
                className={`rounded-full px-4 py-2 ${
                  range === r ? "bg-white" : "border border-white/20 bg-black/20"
                }`}
              >
                <Text className={`text-xs font-semibold ${range === r ? "text-primary" : "text-white"}`}>
                  Last {r === "7d" ? "7 days" : r === "30d" ? "30 days" : "90 days"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </GradientHero>
      </View>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading analytics..." />
      ) : notAvailable ? (
        <EmptyState
          icon="analytics-outline"
          title="Analytics Unavailable"
          description="We couldn't load your analytics. Please check back soon."
          actionTitle="Retry"
          onAction={() => refetch()}
        />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.primary.DEFAULT} />
          }
        >
          <DashboardBody data={data!} />
        </ScrollView>
      )}
    </View>
  );
}

function DashboardBody({ data }: { data: DashboardAnalytics }) {
  const { overview, applications_over_time, views_over_time, top_jobs } = data;

  return (
    <>
      {/* Overview tiles */}
      <View className="flex-row gap-3">
        <StatTile
          icon="eye-outline"
          label="Total Views"
          value={overview.total_views.toLocaleString()}
          changePct={overview.views_change_pct}
          color="#0064EC"
        />
        <StatTile
          icon="document-text-outline"
          label="Applications"
          value={overview.total_applications.toLocaleString()}
          changePct={overview.applications_change_pct}
          color="#059669"
        />
      </View>
      <View className="mt-3 flex-row gap-3">
        <StatTile
          icon="trending-up-outline"
          label="Conversion"
          value={overview.conversion_rate.toFixed(1)}
          suffix="%"
          color="#D97706"
        />
        <StatTile
          icon="briefcase-outline"
          label="Active Jobs"
          value={overview.active_jobs}
          color="#1E3A8A"
        />
      </View>

      {/* Applications chart */}
      <SectionCard title="Applications Over Time" icon="document-text-outline">
        <BarChart data={applications_over_time} color="#059669" />
      </SectionCard>

      {/* Views chart */}
      <SectionCard title="Job Views Over Time" icon="eye-outline">
        <BarChart data={views_over_time} color={colors.primary.DEFAULT} />
      </SectionCard>

      {/* Top jobs */}
      <SectionCard title="Top Performing Jobs" icon="trophy-outline">
        {top_jobs.length === 0 ? (
          <Text className="mt-2 text-xs text-ink-muted">No job data yet.</Text>
        ) : (
          <View>
            {top_jobs.slice(0, 5).map((job) => (
              <TouchableOpacity
                key={job.id}
                className="flex-row items-center justify-between border-b border-border py-3 last:border-b-0"
                onPress={() => router.push(`/(employer)/analytics/job/${job.id}`)}
              >
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-medium text-ink" numberOfLines={1}>
                    {job.title}
                  </Text>
                  <Text className="mt-0.5 text-xs text-ink-muted">
                    {job.views} views · {job.applications} applications
                  </Text>
                </View>
                <View className="items-end">
                  <View className="rounded-full bg-violet-light px-2.5 py-1">
                    <Text className="text-sm font-extrabold text-violet">
                      {job.conversion_rate.toFixed(1)}%
                    </Text>
                  </View>
                  <Text className="mt-0.5 text-[10px] text-ink-muted">conv.</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.ink.muted} style={{ marginLeft: 6 }} />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </SectionCard>
    </>
  );
}
