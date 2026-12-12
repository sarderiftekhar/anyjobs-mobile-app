import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { analyticsApi } from "../../../../src/api/analytics";
import { Badge, Card, EmptyState, LoadingSpinner, GradientHero, SectionCard } from "../../../../src/components/ui";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../../src/theme/colors";
import { shadows } from "../../../../src/theme/shadows";
import { useLightStatusBar } from "../../../../src/hooks/useLightStatusBar";
import type { JobAnalytics, TimeSeriesPoint } from "../../../../src/types/analytics";

type Range = "7d" | "30d" | "90d";

const FUNNEL_COLOR: Record<string, string> = {
  viewed: "#0064EC",
  applied: "#059669",
  shortlisted: "#D97706",
  interviewed: "#1E3A8A",
  hired: "#16A34A",
  rejected: "#DC2626",
};

function BarChart({ data, color = "#0064EC" }: { data: TimeSeriesPoint[]; color?: string }) {
  if (!data || data.length === 0) {
    return (
      <View className="h-28 items-center justify-center">
        <Text className="text-xs text-ink-muted">No data for this range</Text>
      </View>
    );
  }
  const max = Math.max(...data.map((d) => d.value), 1);
  // 90 daily bars with fixed 4pt gaps are wider than the card, which leaves
  // the bars no width at all: drop the gaps on dense ranges.
  return (
    <View className={`mt-2 h-28 flex-row items-end ${data.length > 30 ? "" : "gap-1"}`}>
      {data.map((p, i) => {
        const h = Math.max(4, (p.value / max) * 108);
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
  );
}

export default function JobAnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const jobId = parseInt(id!, 10);
  const [range, setRange] = useState<Range>("30d");
  useLightStatusBar();

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["employer", "analytics", "job", jobId, range],
    queryFn: () => analyticsApi.getJobAnalytics(jobId, { range }).then((r) => r.data.data!),
    enabled: !!jobId,
    retry: false,
  });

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
          <Text className="mt-4 text-[26px] font-extrabold text-white" style={{ letterSpacing: -0.4 }}>Job Analytics</Text>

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
      ) : !data || error ? (
        <EmptyState
          icon="analytics-outline"
          title="No analytics yet"
          description="This job doesn't have analytics data available."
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
          <JobBody data={data} />
        </ScrollView>
      )}
    </View>
  );
}

function JobBody({ data }: { data: JobAnalytics }) {
  return (
    <>
      {/* Title */}
      <Card className="mb-4" variant="elevated">
        <Text className="text-lg font-extrabold text-ink">{data.job_title}</Text>
        <View className="mt-2 flex-row items-center gap-2">
          <Badge text={data.status} variant="info" />
          <Text className="text-xs text-ink-muted">
            Posted {new Date(data.posted_at).toLocaleDateString()}
          </Text>
        </View>
      </Card>

      {/* Stats grid */}
      <View className="mb-2 flex-row flex-wrap gap-3">
        <StatBox label="Views" value={data.views} color="#0064EC" />
        <StatBox label="Applications" value={data.applications} color="#059669" />
        <StatBox label="Shortlisted" value={data.shortlisted} color="#D97706" />
        <StatBox label="Rejected" value={data.rejected} color="#DC2626" />
      </View>
      <LinearGradient
        colors={gradients.cta}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[{ borderRadius: 22, padding: 18, marginBottom: 16, marginTop: 4 }, shadows.brand]}
      >
        <Text className="text-xs font-semibold text-white/75">Conversion Rate</Text>
        <Text className="mt-1 text-4xl font-extrabold text-white" style={{ letterSpacing: -0.8 }}>
          {data.conversion_rate.toFixed(1)}%
        </Text>
        <Text className="text-[11px] text-white/75">
          {data.applications} applications from {data.views} views
        </Text>
      </LinearGradient>

      {/* Applications chart */}
      <SectionCard title="Applications Over Time" icon="document-text-outline" className="mb-4">
        <BarChart data={data.applications_over_time} color="#059669" />
      </SectionCard>

      {/* Views chart */}
      <SectionCard title="Views Over Time" icon="eye-outline" className="mb-4">
        <BarChart data={data.views_over_time} color={colors.primary.DEFAULT} />
      </SectionCard>

      {/* Sources */}
      <SectionCard title="Applicant Sources" icon="git-branch-outline" className="mb-4">
        {data.sources.length === 0 ? (
          <Text className="mt-2 text-xs text-ink-muted">No source data yet.</Text>
        ) : (
          <View>
            {data.sources.map((s) => (
              <View key={s.source} className="mb-2">
                <View className="mb-1 flex-row justify-between">
                  <Text className="text-xs font-medium capitalize text-ink">
                    {s.source.replace(/_/g, " ")}
                  </Text>
                  <Text className="text-xs text-ink-muted">
                    {s.count} ({s.percentage.toFixed(0)}%)
                  </Text>
                </View>
                <View className="h-2.5 overflow-hidden rounded-full bg-background">
                  <LinearGradient
                    colors={gradients.cta}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{
                      width: `${Math.min(100, s.percentage)}%`,
                      height: "100%",
                      borderRadius: 999,
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </SectionCard>

      {/* Funnel */}
      <SectionCard title="Hiring Funnel" icon="funnel-outline" className="mb-0">
        {data.funnel.length === 0 ? (
          <Text className="mt-2 text-xs text-ink-muted">No funnel data yet.</Text>
        ) : (
          <View>
            {data.funnel.map((stage) => {
              const max = Math.max(...data.funnel.map((f) => f.count), 1);
              const pct = (stage.count / max) * 100;
              return (
                <View key={stage.stage} className="mb-2">
                  <View className="mb-1 flex-row justify-between">
                    <Text className="text-xs font-medium capitalize text-ink">
                      {stage.stage}
                    </Text>
                    <Text className="text-xs text-ink-muted">{stage.count}</Text>
                  </View>
                  <View className="h-3 overflow-hidden rounded-full bg-background">
                    <View
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        borderRadius: 999,
                        backgroundColor: FUNNEL_COLOR[stage.stage] ?? colors.ink.muted,
                      }}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </SectionCard>
    </>
  );
}

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View className="flex-1 min-w-[45%]">
      <Card variant="elevated">
        <View className="flex-row items-center">
          <View style={{ height: 10, width: 10, borderRadius: 5, backgroundColor: color, marginRight: 6 }} />
          <Text className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{label}</Text>
        </View>
        <Text className="mt-2 text-2xl font-extrabold text-ink" style={{ letterSpacing: -0.4 }}>{value.toLocaleString()}</Text>
        <View className="mt-2 h-1 rounded-full" style={{ backgroundColor: color, opacity: 0.25 }} />
      </Card>
    </View>
  );
}
