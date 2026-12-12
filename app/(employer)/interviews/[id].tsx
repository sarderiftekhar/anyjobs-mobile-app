import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Linking,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Card, Button, LoadingSpinner, Avatar, GradientHero, SectionCard } from "../../../src/components/ui";
import { ScreenHeader } from "../../../src/components/form";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";
import {
  useInterview,
  useCancelInterview,
  useCompleteInterview,
  useStartInterview,
} from "../../../src/hooks/useInterviews";
import type { InterviewStatus } from "../../../src/types/interview";
import { KeyboardDialog } from "../../../src/components/ui/KeyboardDialog";
import { useBottomBarPadding } from "../../../src/hooks/useBottomBarPadding";

const statusDot = (s: InterviewStatus) =>
  s === "completed"
    ? colors.success
    : s === "cancelled" || s === "no_show"
      ? colors.danger
      : s === "in_progress"
        ? colors.warning
        : colors.violet.soft;

export default function InterviewDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const bottomBarPadding = useBottomBarPadding(8);
  const interviewId = parseInt(id!, 10);

  const { data: interview, isLoading } = useInterview(interviewId);
  const start = useStartInterview();
  const complete = useCompleteInterview();
  const cancel = useCancelInterview();

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  useLightStatusBar();

  if (isLoading || !interview) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Interview" />
        <LoadingSpinner fullScreen />
      </View>
    );
  }

  const dt = new Date(interview.scheduled_at);
  const dateLabel = !isNaN(dt.getTime())
    ? dt.toLocaleString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

  const canStart = interview.status === "confirmed" || interview.status === "scheduled";
  const canComplete = interview.status === "in_progress" || interview.status === "confirmed";
  const canCancel = !["completed", "cancelled", "no_show"].includes(interview.status);

  const confirm = (label: string, onYes: () => void) =>
    Alert.alert(label, `Are you sure you want to ${label.toLowerCase()} this interview?`, [
      { text: "No", style: "cancel" },
      { text: "Yes", onPress: onYes },
    ]);

  const onStart = () =>
    confirm("Start", () =>
      start.mutate(interviewId, {
        onError: (e: any) =>
          Alert.alert("Error", e?.response?.data?.message ?? "Failed to start interview."),
      })
    );

  const onComplete = () =>
    confirm("Complete", () =>
      complete.mutate(interviewId, {
        onError: (e: any) =>
          Alert.alert("Error", e?.response?.data?.message ?? "Failed to complete interview."),
      })
    );

  const onCancelSubmit = () => {
    if (!cancelReason.trim()) {
      return Alert.alert("Reason required", "Please provide a cancellation reason.");
    }
    cancel.mutate(
      { id: interviewId, payload: { reason: cancelReason.trim() } },
      {
        onSuccess: () => {
          setCancelOpen(false);
          setCancelReason("");
          router.back();
        },
        onError: (e: any) =>
          Alert.alert("Error", e?.response?.data?.message ?? "Failed to cancel interview."),
      }
    );
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Gradient hero: header, status, candidate */}
        <GradientHero style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 56 }}>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <TouchableOpacity
                onPress={() => router.back()}
                className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
                accessibilityRole="button"
                accessibilityLabel="Go back"
              >
                <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
              </TouchableOpacity>
              <Text className="ml-3 text-lg font-bold text-white">Interview</Text>
            </View>
            <View className="flex-row items-center rounded-full border border-white/15 bg-black/20 px-3 py-1.5">
              <View className="mr-1.5 h-2 w-2 rounded-full" style={{ backgroundColor: statusDot(interview.status) }} />
              <Text className="text-xs font-bold capitalize text-white">
                {interview.status.replace("_", " ")}
              </Text>
            </View>
          </View>

          {/* Candidate */}
          <View className="mt-6 flex-row items-center">
            <View className="rounded-full border-2 border-white/40 p-0.5">
              <Avatar
                name={interview.candidate?.name ?? "?"}
                uri={interview.candidate?.avatar_url ?? undefined}
                size="lg"
              />
            </View>
            <View className="ml-3 flex-1">
              <Text className="text-xl font-extrabold text-white" style={{ letterSpacing: -0.3 }}>
                {interview.candidate?.name ?? "Candidate"}
              </Text>
              <Text className="text-sm text-white/75">
                {interview.job?.title ?? `Job #${interview.job_id}`}
              </Text>
            </View>
          </View>
        </GradientHero>

        <View className="px-4">
        {/* Details */}
        <Card className="-mt-10 mb-1" variant="elevated">
          <Text className="mb-2 text-xs font-bold uppercase tracking-wider text-violet">
            {interview.title || "Details"}
          </Text>
          <DetailRow icon="calendar-outline" label="When" value={dateLabel} />
          <DetailRow
            icon="time-outline"
            label="Duration"
            value={`${interview.duration_minutes} minutes`}
          />
          <DetailRow
            icon={
              interview.type === "video"
                ? "videocam-outline"
                : interview.type === "phone"
                  ? "call-outline"
                  : "location-outline"
            }
            label="Type"
            value={interview.type}
          />
          {interview.meeting_link ? (
            <TouchableOpacity
              className="mt-3 flex-row items-center rounded-2xl bg-primary/10 px-3 py-2.5"
              onPress={() => Linking.openURL(interview.meeting_link!)}
            >
              <Ionicons name="link" size={16} color={colors.primary.DEFAULT} />
              <Text
                className="ml-2 flex-1 text-sm font-semibold text-primary"
                numberOfLines={1}
              >
                {interview.meeting_link}
              </Text>
            </TouchableOpacity>
          ) : null}
          {interview.location ? (
            <DetailRow icon="location-outline" label="Location" value={interview.location} />
          ) : null}
        </Card>

        {interview.description ? (
          <SectionCard title="Notes" icon="document-text-outline">
            <Text className="text-sm leading-5 text-ink-soft">
              {interview.description}
            </Text>
          </SectionCard>
        ) : null}

        {interview.status === "cancelled" && interview.cancellation_reason ? (
          <Card className="mt-4 border-danger/30 bg-danger/5">
            <View className="mb-1 flex-row items-center">
              <Ionicons name="close-circle" size={16} color={colors.danger} />
              <Text className="ml-1.5 text-xs font-bold uppercase text-danger">
                Cancellation reason
              </Text>
            </View>
            <Text className="text-sm leading-5 text-ink-soft">
              {interview.cancellation_reason}
            </Text>
          </Card>
        ) : null}
        </View>
      </ScrollView>

      {/* Actions */}
      <View
        className="rounded-t-3xl bg-white px-4 pt-4"
        style={[shadows.tab, { paddingBottom: bottomBarPadding }]}
      >
        <View className="flex-row gap-2">
          {canStart && (
            <Button
              title="Start"
              className="flex-1"
              onPress={onStart}
              loading={start.isPending}
            />
          )}
          {canComplete && (
            <Button
              title="Complete"
              variant="secondary"
              className="flex-1"
              onPress={onComplete}
              loading={complete.isPending}
            />
          )}
        </View>
        {canCancel && (
          <View className="mt-2 flex-row gap-2">
            <Button
              title="Reschedule"
              variant="outline"
              className="flex-1"
              onPress={() =>
                router.push(`/(employer)/interviews/reschedule/${interview.id}`)
              }
            />
            <Button
              title="Cancel"
              variant="danger"
              className="flex-1"
              onPress={() => setCancelOpen(true)}
            />
          </View>
        )}
      </View>

      {/* Cancel modal */}
      <KeyboardDialog visible={cancelOpen} onRequestClose={() => setCancelOpen(false)}>
            <Text className="mb-2 text-lg font-semibold text-ink">
              Cancel interview
            </Text>
            <Text className="mb-3 text-sm text-ink-muted">
              Please tell the candidate why. Required.
            </Text>
            <TextInput
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              numberOfLines={4}
              placeholder="Reason..."
              placeholderTextColor={colors.ink.muted}
              className="min-h-[90px] rounded-2xl border border-border bg-background p-3 text-sm text-ink"
              style={{ textAlignVertical: "top" }}
            />
            <View className="mt-4 flex-row gap-2">
              <Button
                title="Back"
                variant="outline"
                className="flex-1"
                onPress={() => setCancelOpen(false)}
              />
              <Button
                title="Confirm cancel"
                variant="danger"
                className="flex-1"
                loading={cancel.isPending}
                onPress={onCancelSubmit}
              />
            </View>
      </KeyboardDialog>
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View className="mt-2.5 flex-row items-center">
      <LinearGradient
        colors={gradients.ctaSoft}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" }}
      >
        <Ionicons name={icon} size={17} color={colors.violet.DEFAULT} />
      </LinearGradient>
      <View className="ml-3 flex-1">
        <Text className="text-[11px] font-medium text-ink-muted">{label}:</Text>
        <Text className="text-sm font-semibold capitalize text-ink" numberOfLines={2}>
          {value}
        </Text>
      </View>
    </View>
  );
}
