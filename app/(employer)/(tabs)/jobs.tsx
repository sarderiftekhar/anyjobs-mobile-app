import { useState, useMemo } from "react";
import {
  View, Text, FlatList, RefreshControl, ActivityIndicator, Alert, Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useEmployerJobs, useUpdateJobStatus, useDeleteJob } from "../../../src/hooks/useEmployer";
import { Card, Badge, Button, EmptyState, LoadingSpinner } from "../../../src/components/ui";
import type { EmployerJob } from "../../../src/api/employer";
import { PressableScale } from "../../../src/components/animation/PressableScale";
import { MAX_ANIMATED_INDEX, staggerDelay } from "../../../src/components/animation/entrance";
import { LinearGradient } from "expo-linear-gradient";
import { TabHero, GlassChip, HeroPillButton } from "../../../src/components/employer/TabHero";
import { colors, gradients } from "../../../src/theme/colors";

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "draft", label: "Draft" },
  { key: "paused", label: "Paused" },
  { key: "closed", label: "Closed" },
];

const STATUS_BADGE: Record<string, "success" | "warning" | "gray" | "danger" | "info"> = {
  active: "success", draft: "warning", paused: "info", closed: "gray", expired: "danger",
};

function EmployerJobCard({ job, index = 0 }: { job: EmployerJob; index?: number }) {
  const updateStatus = useUpdateJobStatus();
  const deleteJob = useDeleteJob();

  const handleStatusAction = (status: string) => {
    updateStatus.mutate({ id: job.id, status });
  };

  const handleDelete = () => {
    const doDelete = () => deleteJob.mutate(job.id);
    // Alert is a no-op on react-native-web, so use the browser confirm there.
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(`Delete "${job.title}"? This cannot be undone.`)) {
        doDelete();
      }
      return;
    }
    Alert.alert("Delete Job", `Delete "${job.title}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: doDelete },
    ]);
  };

  return (
    <Card
      className="mb-3"
      animated={index < MAX_ANIMATED_INDEX}
      delay={staggerDelay(index)}
    >
      <View className="flex-row items-center">
        <LinearGradient
          colors={gradients.logo}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", marginRight: 12 }}
        >
          <Ionicons name="briefcase" size={20} color="#FFFFFF" />
        </LinearGradient>
        <View className="flex-1">
          <Text className="text-[17px] font-extrabold text-ink" style={{ letterSpacing: -0.2 }} numberOfLines={1}>
            {job.title}
          </Text>
          <Text className="text-sm text-ink-muted" numberOfLines={1}>
            {[job.location, job.work_arrangement].filter(Boolean).join(" · ")}
          </Text>
        </View>
      </View>

      <View className="mt-3 flex-row items-center gap-2">
        <Badge text={job.status} variant={STATUS_BADGE[job.status] ?? "gray"} />
        <Text className="text-xs text-ink-muted">
          Posted {new Date(job.posted_at).toLocaleDateString()}
        </Text>
      </View>

      {/* Analytics */}
      <View className="mt-3 flex-row flex-wrap gap-2">
        <View className="flex-row items-center rounded-lg bg-primary-light px-2.5 py-1.5">
          <Ionicons name="eye" size={13} color={colors.primary.DEFAULT} />
          <Text className="ml-1 text-xs font-semibold text-primary">{job.views_count} views</Text>
        </View>
        <View className="flex-row items-center rounded-lg bg-violet-light px-2.5 py-1.5">
          <Ionicons name="document-text" size={13} color={colors.violet.DEFAULT} />
          <Text className="ml-1 text-xs font-semibold text-violet">{job.applications_count} applicants</Text>
        </View>
        <View className="flex-row items-center rounded-lg bg-warning/15 px-2.5 py-1.5">
          <Ionicons name="star" size={13} color={colors.warning} />
          <Text className="ml-1 text-xs font-semibold text-ink-soft">{job.shortlisted_count} shortlisted</Text>
        </View>
      </View>

      {/* Actions */}
      <View className="mt-4 flex-row items-center gap-2 border-t border-dashed border-border pt-3.5">
        <Button
          title="Edit"
          variant="outline"
          size="sm"
          radius="lg"
          style={{ flex: 1 }}
          onPress={() => router.push(`/(employer)/job/create?id=${job.id}`)}
        />
        {job.status === "draft" && (
          <Button title="Publish" size="sm" radius="lg" style={{ flex: 1 }} loading={updateStatus.isPending} onPress={() => handleStatusAction("active")} />
        )}
        {job.status === "active" && (
          <Button title="Pause" variant="secondary" size="sm" radius="lg" style={{ flex: 1 }} loading={updateStatus.isPending} onPress={() => handleStatusAction("paused")} />
        )}
        {job.status === "paused" && (
          <Button title="Resume" size="sm" radius="lg" style={{ flex: 1 }} loading={updateStatus.isPending} onPress={() => handleStatusAction("active")} />
        )}
        <PressableScale
          className="h-9 w-9 items-center justify-center rounded-lg bg-danger/10"
          onPress={handleDelete}
          scaleTo={0.9}
          accessibilityRole="button"
          accessibilityLabel="Delete job"
        >
          <Ionicons name="trash-outline" size={18} color={colors.danger} />
        </PressableScale>
      </View>
    </Card>
  );
}

export default function EmployerJobsScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState("all");

  const statusFilter = activeTab === "all" ? undefined : activeTab;
  const { data, isLoading, refetch, isRefetching, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useEmployerJobs(statusFilter);

  const jobs = useMemo(() => data?.pages.flatMap((p) => p.data) ?? [], [data]);

  return (
    <View className="flex-1 bg-background">
      <TabHero
        title="My Jobs"
        right={
          <HeroPillButton
            label="New"
            icon={<Ionicons name="add" size={16} color={colors.primary.DEFAULT} />}
            onPress={() => router.push("/(employer)/job/create")}
          />
        }
      >
        {/* Status tabs */}
        <FlatList
          horizontal
          data={STATUS_TABS}
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -16 }}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          renderItem={({ item }) => (
            <GlassChip
              label={item.label}
              active={activeTab === item.key}
              onPress={() => setActiveTab(item.key)}
            />
          )}
          keyExtractor={(item) => item.key}
        />
      </TabHero>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading jobs..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon="briefcase-outline"
          title="No Jobs Posted"
          description="Create your first job posting to start finding talent."
          actionTitle="Post a Job"
          onAction={() => router.push("/(employer)/job/create")}
        />
      ) : (
        <FlatList
          data={jobs}
          renderItem={({ item, index }) => <EmployerJobCard job={item as EmployerJob} index={index} />}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
          onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}
          onEndReachedThreshold={0.5}
          ListFooterComponent={isFetchingNextPage ? <ActivityIndicator size="small" color={colors.primary.DEFAULT} /> : null}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.primary.DEFAULT} />}
        />
      )}
    </View>
  );
}
