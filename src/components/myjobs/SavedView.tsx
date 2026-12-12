import { useCallback, useState } from "react";
import { View, Text, FlatList, RefreshControl, Alert } from "react-native";
import Animated, { ReduceMotion, SlideInDown, SlideOutDown } from "react-native-reanimated";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSavedJobs, useUnsaveJob } from "../../hooks/useJobs";
import { JobCard } from "../../components/job";
import { EmptyState, LoadingSpinner, Button } from "../../components/ui";
import { jobsApi } from "../../api/jobs";
import { PressableScale } from "../../components/animation/PressableScale";
import { enterFade, nativeOnly } from "../../components/animation/entrance";
import { useCandidateTabBar } from "../../hooks/useCandidateTabBar";
import { colors } from "../../theme/colors";
import { shadows } from "../../theme/shadows";

const BAR_IN = SlideInDown.springify(320).dampingRatio(1).reduceMotion(ReduceMotion.System);
const BAR_OUT = SlideOutDown.duration(180).reduceMotion(ReduceMotion.System);

/** Saved segment of My Jobs: saved jobs with multi-select bulk actions. */
export function SavedView() {
  const tabBar = useCandidateTabBar();
  const { data: savedJobs, isLoading, refetch, isRefetching } = useSavedJobs();
  const unsaveJob = useUnsaveJob();

  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);

  const handleUnsave = useCallback((jobId: number) => unsaveJob.mutate(jobId), [unsaveJob]);

  const toggleSelect = (id: number) =>
    setSelected((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const exitSelect = () => {
    setSelectMode(false);
    setSelected(new Set());
  };

  const ids = Array.from(selected);

  const bulkRemove = () => {
    if (!ids.length) return;
    Alert.alert("Remove saved jobs", `Remove ${ids.length} job(s) from saved?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          setBusy(true);
          try {
            await jobsApi.bulkRemoveSaved(ids);
            await refetch();
            exitSelect();
          } catch {
            Alert.alert("Error", "Couldn't remove those jobs.");
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const bulkApply = () => {
    if (!ids.length) return;
    Alert.alert("Apply to selected", `Submit applications to ${ids.length} job(s)?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Apply",
        onPress: async () => {
          setBusy(true);
          try {
            const res = await jobsApi.bulkApplySaved(ids);
            const d = res.data.data;
            const needsAnswers = d?.needs_answers ?? [];
            let message = `Applied to ${d?.applied ?? 0}. ${d?.skipped ? `${d.skipped} skipped.` : ""}`;
            if (needsAnswers.length) {
              // These employers ask screening questions, so each needs its own application.
              message += `\n\nThese ask a few questions, so apply to them one at a time:\n${needsAnswers
                .map((j) => `• ${j.title}`)
                .join("\n")}`;
            }
            Alert.alert(
              "Done",
              message,
              needsAnswers.length
                ? [
                    { text: "Later", style: "cancel" },
                    {
                      text: needsAnswers.length === 1 ? "Apply now" : `Apply to "${needsAnswers[0].title}"`,
                      onPress: () => router.push(`/(candidate)/apply/${needsAnswers[0].job_id}`),
                    },
                  ]
                : undefined,
            );
            await refetch();
            exitSelect();
          } catch {
            Alert.alert("Error", "Couldn't apply to those jobs.");
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <View className="flex-1 bg-background">
      {/* Select / Cancel for bulk actions (the title lives in the My Jobs header). */}
      <View className="flex-row items-center justify-end px-4 pb-1 pt-3">
        {savedJobs && savedJobs.length > 0 && (
          selectMode ? (
            <PressableScale onPress={exitSelect} activeOpacity={0.6} accessibilityRole="button" className="rounded-full border border-border bg-white px-3.5 py-1.5">
              <Text className="text-sm font-semibold text-ink-soft">Cancel</Text>
            </PressableScale>
          ) : (
            <PressableScale onPress={() => setSelectMode(true)} activeOpacity={0.6} accessibilityRole="button" className="flex-row items-center rounded-full bg-violet-light px-3.5 py-1.5">
              <Ionicons name="checkbox-outline" size={14} color={colors.violet.DEFAULT} />
              <Text className="ml-1.5 text-sm font-semibold text-violet">Select</Text>
            </PressableScale>
          )
        )}
      </View>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading saved jobs..." />
      ) : !savedJobs || savedJobs.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title="No Saved Jobs"
          description="Save jobs you're interested in to review them later."
          actionTitle="Browse Jobs"
        />
      ) : (
        <FlatList
          data={savedJobs}
          renderItem={({ item, index }) =>
            selectMode ? (
              <Animated.View entering={enterFade(0, 180)}>
              <PressableScale
                className={`mb-3 flex-row items-center rounded-3xl border bg-surface p-4 ${
                  selected.has(item.id) ? "border-violet/40" : "border-border"
                }`}
                style={shadows.card}
                onPress={() => toggleSelect(item.id)}
                scaleTo={0.98}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected.has(item.id) }}
              >
                <Ionicons
                  name={selected.has(item.id) ? "checkbox" : "square-outline"}
                  size={22}
                  color={selected.has(item.id) ? colors.violet.DEFAULT : colors.ink.muted}
                />
                <View className="ml-3 flex-1">
                  <Text className="text-base font-bold text-ink" numberOfLines={1}>{item.title}</Text>
                  <Text className="text-sm text-ink-muted" numberOfLines={1}>
                    {(item as any).company?.name ?? (item as any).company_name ?? ""}
                  </Text>
                </View>
              </PressableScale>
              </Animated.View>
            ) : (
              <JobCard job={{ ...item, is_saved: true }} index={index} onSaveToggle={(id) => handleUnsave(id)} />
            )
          }
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16, paddingBottom: tabBar.height + (selectMode ? 96 : 16) }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.primary.DEFAULT} />
          }
        />
      )}

      {selectMode && (
        <Animated.View entering={nativeOnly(BAR_IN)} exiting={nativeOnly(BAR_OUT)} style={{ position: "absolute", left: 0, right: 0, bottom: tabBar.height }}>
        <View
          className="flex-row rounded-t-3xl bg-surface px-4 pt-4"
          style={[shadows.sheet, { paddingBottom: 12 }]}
        >
          <View className="mr-2 flex-1">
            <Button title={`Remove (${ids.length})`} variant="outline" disabled={!ids.length || busy} onPress={bulkRemove} />
          </View>
          <View className="ml-2 flex-1">
            <Button title={`Apply (${ids.length})`} loading={busy} disabled={!ids.length} onPress={bulkApply} />
          </View>
        </View>
        </Animated.View>
      )}
    </View>
  );
}
