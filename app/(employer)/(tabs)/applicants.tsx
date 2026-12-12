import { useState, useMemo } from "react";
import {
  View, Text, FlatList, RefreshControl, ActivityIndicator, Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useApplicants, useUpdateApplicantStatus } from "../../../src/hooks/useEmployer";
import { Avatar, Badge, Button, Card, EmptyState, LoadingSpinner } from "../../../src/components/ui";
import type { Applicant } from "../../../src/api/employer";
import { PressableScale } from "../../../src/components/animation/PressableScale";
import { useMessageCandidate } from "../../../src/hooks/useMessageCandidate";
import { MAX_ANIMATED_INDEX, staggerDelay } from "../../../src/components/animation/entrance";
import { LinearGradient } from "expo-linear-gradient";
import { TabHero, GlassChip } from "../../../src/components/employer/TabHero";
import { colors, gradients } from "../../../src/theme/colors";

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "applied", label: "New" },
  { key: "shortlisted", label: "Shortlisted" },
  { key: "interviewed", label: "Interview" },
  { key: "rejected", label: "Rejected" },
];

function ApplicantCard({ applicant, index = 0 }: { applicant: Applicant; index?: number }) {
  const startChat = useMessageCandidate();
  const updateStatus = useUpdateApplicantStatus();

  const handleAction = (status: string) => {
    updateStatus.mutate(
      { id: applicant.id, status },
      {
        onError: (err: any) =>
          Alert.alert(
            "Couldn't update applicant",
            err?.response?.data?.message ?? "Please try again.",
          ),
      },
    );
  };

  return (
    <PressableScale
      className="mb-3"
      scaleTo={0.98}
      activeOpacity={0.9}
      onPress={() => router.push(`/(employer)/applicant/${applicant.id}`)}
      accessibilityRole="button"
    >
      <Card animated={index < MAX_ANIMATED_INDEX} delay={staggerDelay(index)}>
        <View className="flex-row items-center">
          <Avatar name={applicant.candidate.name} uri={applicant.candidate.avatar_url} size="lg" />
          <View className="ml-3 flex-1">
            <Text className="text-[17px] font-extrabold text-ink" style={{ letterSpacing: -0.2 }}>
              {applicant.candidate.name}
            </Text>
            <Text className="text-sm text-ink-muted" numberOfLines={1}>
              {applicant.candidate.title ?? "Candidate"}
            </Text>
            {applicant.candidate.location && (
              <Text className="text-xs text-ink-muted" numberOfLines={1}>{applicant.candidate.location}</Text>
            )}
          </View>
        </View>

        {/* Job + match */}
        <View className="mt-3 flex-row items-center justify-between rounded-xl bg-background px-3 py-2">
          <Text className="mr-2 flex-1 text-xs font-medium text-ink-soft" numberOfLines={1}>For: {applicant.job_title}</Text>
          <LinearGradient
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flexDirection: "row", alignItems: "center", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}
          >
            <Ionicons name="star" size={12} color="#FDE68A" />
            <Text className="ml-1 text-xs font-extrabold text-white">{applicant.match_score}%</Text>
          </LinearGradient>
        </View>

        {/* Skills */}
        {applicant.candidate.skills.length > 0 && (
          <View className="mt-2 flex-row flex-wrap gap-1">
            {applicant.candidate.skills.slice(0, 4).map((skill) => (
              <Badge key={skill} text={skill} variant="primary" />
            ))}
          </View>
        )}

        {/* Date */}
        <Text className="mt-2 text-xs text-ink-muted">
          Applied {new Date(applicant.applied_at).toLocaleDateString()}
        </Text>

        {/* Quick actions */}
        <View className="mt-3 flex-row gap-2 border-t border-dashed border-border pt-3">
          {applicant.status === "applied" && (
            <>
              <Button title="Shortlist" size="sm" className="flex-1" onPress={() => handleAction("shortlisted")} />
              <Button title="Reject" variant="outline" size="sm" className="flex-1" onPress={() => handleAction("rejected")} />
            </>
          )}
          {applicant.status === "shortlisted" && (
            <Button title="Schedule Interview" size="sm" className="flex-1" onPress={() => handleAction("interviewed")} />
          )}
          <PressableScale
            className="items-center justify-center rounded-full bg-violet-light px-3.5 py-2"
            onPress={() => startChat.mutate(applicant.candidate.id)}
            disabled={startChat.isPending}
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel="Message candidate"
          >
            <Ionicons name="chatbubble-outline" size={16} color={colors.violet.DEFAULT} />
          </PressableScale>
        </View>
      </Card>
    </PressableScale>
  );
}

export default function ApplicantsScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState("all");
  const [sortBy, setSortBy] = useState("match_score");

  const statusFilter = activeTab === "all" ? undefined : activeTab;
  const { data, isLoading, refetch, isRefetching, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useApplicants({ status: statusFilter, sort: sortBy });

  const applicants = useMemo(() => data?.pages.flatMap((p) => p.data) ?? [], [data]);

  return (
    <View className="flex-1 bg-background">
      <TabHero title="Applicants">
        {/* Tabs */}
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

      {/* Sort */}
      <View className="flex-row items-center justify-end px-4 pt-3">
        <PressableScale
          onPress={() => setSortBy(sortBy === "match_score" ? "applied_at" : "match_score")}
          activeOpacity={0.6}
          accessibilityRole="button"
          className="flex-row items-center rounded-full border border-border bg-surface px-3 py-1.5"
        >
          <Ionicons name="swap-vertical" size={13} color={colors.violet.DEFAULT} />
          <Text className="ml-1 text-xs text-ink-muted">Sort by: </Text>
          <Text className="text-xs font-bold text-primary">
            {sortBy === "match_score" ? "Match Score" : "Date Applied"}
          </Text>
        </PressableScale>
      </View>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading applicants..." />
      ) : applicants.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No Applicants"
          description="Applicants will appear here once you have active job postings."
        />
      ) : (
        <FlatList
          data={applicants}
          renderItem={({ item, index }) => <ApplicantCard applicant={item} index={index} />}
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
