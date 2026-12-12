import { useState, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Linking,
  Alert,
  Modal,
  TextInput,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, isPast, formatDistanceToNow } from "date-fns";
import { candidateExtrasApi } from "../../api/candidateExtras";
import { Card, Badge, Button, DatePicker, EmptyState, LoadingSpinner, Select } from "../../components/ui";
import type { Interview } from "../../types/candidate";
import { KeyboardDialog } from "../../components/ui/KeyboardDialog";
import { MAX_CONTENT_WIDTH } from "../../theme/layout";
import { useCandidateTabBar } from "../../hooks/useCandidateTabBar";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../theme/colors";

const TABS: { key: "upcoming" | "past"; label: string }[] = [
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
];

const STATUS_VARIANT: Record<string, "success" | "warning" | "danger" | "info" | "gray"> = {
  confirmed: "success",
  scheduled: "info",
  rescheduled: "warning",
  completed: "gray",
  cancelled: "danger",
  "no-show": "danger",
  awaiting_candidate: "warning",
};

/** An invitation to pick one of the employer's offered times. */
function PickTimeCard({ interview, onPick }: { interview: Interview; onPick: () => void }) {
  return (
    <Card className="mb-3 rounded-3xl border border-violet/25 bg-violet-light" variant="elevated">
      <View className="flex-row items-start justify-between">
        <LinearGradient
          colors={gradients.cta}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", marginRight: 12 }}
        >
          <Ionicons name="time-outline" size={20} color="#FFFFFF" />
        </LinearGradient>
        <View className="flex-1 pr-3">
          <Text className="text-base font-bold text-ink" numberOfLines={1}>
            {interview.job_title}
          </Text>
          <Text className="mt-0.5 text-sm text-ink-muted" numberOfLines={1}>
            {interview.company_name}
          </Text>
        </View>
        <Badge text="Pick a time" variant="warning" />
      </View>
      <Text className="mt-3 text-sm text-ink">
        {interview.slots.length
          ? `${interview.company_name || "The employer"} offered ${interview.slots.length} time${interview.slots.length === 1 ? "" : "s"}${interview.duration_minutes ? ` for a ${interview.duration_minutes}-minute ${interview.type.replace("-", " ")} interview` : ""}.`
          : "All the offered times have passed. Message the employer to ask for new ones."}
      </Text>
      {interview.slots.length > 0 && (
        <View className="mt-4">
          <Button title="Choose a time" size="sm" onPress={onPick} />
        </View>
      )}
    </Card>
  );
}

function SlotPickerModal({
  interview,
  onClose,
  onChoose,
  choosing,
  onDeclineAll,
}: {
  interview: Interview | null;
  onClose: () => void;
  onChoose: (slotId: number) => void;
  choosing: boolean;
  onDeclineAll: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <Modal visible={!!interview} transparent animationType="slide" onRequestClose={onClose} onShow={() => setSelected(null)}>
      <View className="flex-1 justify-end bg-black/40">
        <View className="w-full self-center rounded-t-3xl bg-white px-5 pt-5" style={{ paddingBottom: insets.bottom + 16, maxHeight: "85%", maxWidth: MAX_CONTENT_WIDTH }}>
          <Text className="text-lg font-bold text-ink">Choose a time</Text>
          <Text className="mt-1 text-sm text-ink-muted">
            Times are shown in your time zone. You'll get a calendar invite once you choose.
          </Text>
          <ScrollView className="mt-3" style={{ flexGrow: 0 }}>
            {interview?.slots.map((slot) => {
              const start = new Date(slot.starts_at);
              const end = new Date(slot.ends_at);
              const active = selected === slot.id;
              return (
                <TouchableOpacity
                  key={slot.id}
                  activeOpacity={0.8}
                  onPress={() => setSelected(slot.id)}
                  className={`mt-2 flex-row items-center rounded-2xl border px-4 ${active ? "border-violet/50 bg-violet-light" : "border-border bg-white"}`}
                  style={{ minHeight: 56 }}
                >
                  <Ionicons name={active ? "radio-button-on" : "radio-button-off"} size={20} color={active ? colors.violet.DEFAULT : colors.borderStrong} />
                  <View className="ml-3">
                    <Text className="text-sm font-semibold text-ink">{format(start, "EEE, MMM d")}</Text>
                    <Text className="text-sm text-ink-muted">
                      {format(start, "h:mm a")} – {format(end, "h:mm a")}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <View className="mt-5" style={{ gap: 10 }}>
            <Button
              title="Confirm this time"
              disabled={selected === null}
              loading={choosing}
              onPress={() => selected !== null && onChoose(selected)}
            />
            <Button title="Not now" variant="outline" disabled={choosing} onPress={onClose} />
            <TouchableOpacity
              className="items-center py-2"
              onPress={onDeclineAll}
              disabled={choosing}
              accessibilityRole="button"
            >
              <Text className="text-sm font-medium text-danger">None of these times work</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Times offered when proposing a new interview slot, every 15 minutes. */
const TIME_OPTIONS = Array.from({ length: (21 - 7) * 4 + 1 }, (_, i) => {
  const minutes = 7 * 60 + i * 15;
  const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mm = String(minutes % 60).padStart(2, "0");
  return { value: `${hh}:${mm}`, label: format(new Date(2000, 0, 1, minutes / 60, minutes % 60), "h:mm a") };
});

function DetailRow({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View className="mt-3 flex-row items-start">
      <View className="h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
        <Ionicons name={icon} size={16} color={colors.primary.DEFAULT} />
      </View>
      <View className="ml-2.5 flex-1">
        <Text className="text-xs font-medium uppercase text-ink-muted">{label}</Text>
        <Text className="mt-0.5 text-sm text-ink">{value}</Text>
      </View>
    </View>
  );
}

/** Everything the employer shared about an interview. */
function InterviewDetailSheet({ interview, onClose }: { interview: Interview | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const scheduled = interview?.scheduled_at ? new Date(interview.scheduled_at) : null;
  const interviewer = interview
    ? [interview.interviewer_name, interview.interviewer_title].filter(Boolean).join(", ")
    : "";
  return (
    <Modal visible={!!interview} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/40">
        <View
          className="w-full self-center rounded-t-3xl bg-white"
          style={{ maxHeight: "85%", maxWidth: MAX_CONTENT_WIDTH }}
        >
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 16 }}>
            <Text className="text-lg font-bold text-ink">{interview?.job_title}</Text>
            {interview?.company_name ? (
              <Text className="mt-0.5 text-sm text-ink-muted">{interview.company_name}</Text>
            ) : null}
            <DetailRow
              icon="calendar-outline"
              label="When"
              value={scheduled ? format(scheduled, "EEEE d MMMM yyyy · h:mm a") : null}
            />
            <DetailRow
              icon={interview?.type === "phone" ? "call-outline" : interview?.type === "video" ? "videocam-outline" : "location-outline"}
              label="Format"
              value={
                interview
                  ? `${interview.type.replace("-", " ")}${interview.duration_minutes ? ` · ${interview.duration_minutes} min` : ""}`
                  : null
              }
            />
            <DetailRow icon="pin-outline" label="Location" value={interview?.location} />
            <DetailRow icon="person-outline" label="Interviewer" value={interviewer || null} />
            <DetailRow icon="information-circle-outline" label="About this interview" value={interview?.description} />
            <DetailRow icon="clipboard-outline" label="How to prepare" value={interview?.preparation_notes} />
            {/* Older payloads put the description in `notes`; don't show it twice. */}
            <DetailRow
              icon="chatbox-ellipses-outline"
              label="Notes"
              value={interview?.notes && interview.notes !== interview.description ? interview.notes : null}
            />
            {interview?.meeting_url ? (
              <View className="mt-5">
                <Button
                  title="Join meeting"
                  icon={<Ionicons name="videocam-outline" size={18} color="#fff" />}
                  onPress={() => Linking.openURL(interview.meeting_url!)}
                />
              </View>
            ) : null}
            <View className="mt-3">
              <Button title="Close" variant="outline" onPress={onClose} />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function InterviewCard({
  interview,
  onConfirm,
  onCancel,
  onReschedule,
  onOpen,
}: {
  interview: Interview;
  onConfirm?: (id: number) => void;
  onCancel?: (id: number) => void;
  onReschedule?: (id: number) => void;
  onOpen: (interview: Interview) => void;
}) {
  const scheduled = interview.scheduled_at ? new Date(interview.scheduled_at) : null;
  const past = scheduled ? isPast(scheduled) : false;

  const handleJoin = async () => {
    if (!interview.meeting_url) return;
    const supported = await Linking.canOpenURL(interview.meeting_url);
    if (supported) Linking.openURL(interview.meeting_url);
    else Alert.alert("Cannot open link", interview.meeting_url);
  };

  return (
    <Card className="mb-3 rounded-3xl" variant="elevated">
      <View className="flex-row items-start justify-between">
        <LinearGradient
          colors={gradients.logo}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", marginRight: 12 }}
        >
          <Ionicons name="calendar" size={20} color="#FFFFFF" />
        </LinearGradient>
        <View className="flex-1 pr-3">
          <Text className="text-base font-bold text-ink" numberOfLines={1}>
            {interview.job_title}
          </Text>
          <Text className="mt-0.5 text-sm text-ink-muted" numberOfLines={1}>
            {interview.company_name}
          </Text>
        </View>
        <Badge
          text={interview.status.replace(/[-_]/g, " ")}
          variant={STATUS_VARIANT[interview.status] ?? "gray"}
        />
      </View>

      <View className="mt-3 gap-2 rounded-2xl bg-background p-3">
        {scheduled && (
          <View className="flex-row flex-wrap items-center">
            <Ionicons name="calendar-outline" size={15} color={colors.primary.DEFAULT} />
            <Text className="ml-1.5 text-sm text-ink">
              {format(scheduled, "EEE, MMM d · h:mm a")}
            </Text>
            <Text className="ml-2 text-xs text-ink-muted">
              ({formatDistanceToNow(scheduled, { addSuffix: true })})
            </Text>
          </View>
        )}
        <View className="flex-row items-center">
          <Ionicons
            name={
              interview.type === "video"
                ? "videocam-outline"
                : interview.type === "phone"
                  ? "call-outline"
                  : "location-outline"
            }
            size={15}
            color={colors.violet.DEFAULT}
          />
          <Text className="ml-1.5 flex-1 text-sm text-ink-muted">
            {interview.type.replace("-", " ")}
            {interview.duration_minutes ? ` · ${interview.duration_minutes} min` : ""}
          </Text>
        </View>
        {interview.location && (
          <View className="flex-row items-center">
            <Ionicons name="pin-outline" size={15} color={colors.primary.DEFAULT} />
            <Text className="ml-1.5 flex-1 text-sm text-ink-muted" numberOfLines={1}>
              {interview.location}
            </Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        className="mt-3 flex-row items-center self-start py-1"
        onPress={() => onOpen(interview)}
        accessibilityRole="button"
      >
        <Text className="text-sm font-medium text-primary">View details</Text>
        <Ionicons name="chevron-forward" size={14} color={colors.primary.DEFAULT} />
      </TouchableOpacity>

      {!past && (interview.status === "scheduled" || interview.status === "confirmed") && (
        // Up to four actions: two per row so labels never run off the card.
        <View className="mt-4 flex-row flex-wrap gap-2">
          {interview.meeting_url && (
            <Button title="Join" size="sm" className="grow basis-[45%]" onPress={handleJoin} />
          )}
          {interview.status === "scheduled" && onConfirm && (
            <Button
              title="Confirm"
              size="sm"
              variant="outline"
              className="grow basis-[45%]"
              onPress={() => onConfirm(interview.id)}
            />
          )}
          {onReschedule && (
            <Button
              title="Reschedule"
              size="sm"
              variant="ghost"
              className="grow basis-[45%]"
              onPress={() => onReschedule(interview.id)}
            />
          )}
          {onCancel && (
            <Button
              title="Cancel"
              size="sm"
              variant="ghost"
              className="grow basis-[45%]"
              onPress={() => onCancel(interview.id)}
            />
          )}
        </View>
      )}
    </Card>
  );
}

/** Interviews segment of My Jobs: upcoming / past interviews and responses. */
export function InterviewsView() {
  const tabBar = useCandidateTabBar();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

  const { data, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["candidate", "interviews"],
    queryFn: () => candidateExtrasApi.interviews.list(),
  });

  const confirmMutation = useMutation({
    mutationFn: (id: number) => candidateExtrasApi.interviews.confirm(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["candidate", "interviews"] }),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      candidateExtrasApi.interviews.cancel(id, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["candidate", "interviews"] }),
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ id, when, reason }: { id: number; when: string; reason?: string }) =>
      candidateExtrasApi.interviews.reschedule(id, when, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["candidate", "interviews"] }),
  });

  // The employer sees the reason (required on the web too).
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const submitCancel = async () => {
    if (!cancelReason.trim()) {
      Alert.alert("Add a reason", "Let the employer know why you're cancelling.");
      return;
    }
    try {
      const res = await cancelMutation.mutateAsync({ id: cancelId!, reason: cancelReason.trim() });
      setCancelId(null);
      Alert.alert("Interview cancelled", res.message ?? "The employer has been told.");
    } catch (e: any) {
      Alert.alert("Couldn't cancel", e?.response?.data?.message ?? "Please try again.");
    }
  };

  const chooseSlotMutation = useMutation({
    mutationFn: ({ id, slotId }: { id: number; slotId: number }) =>
      candidateExtrasApi.interviews.chooseSlot(id, slotId),
    onSettled: () => qc.invalidateQueries({ queryKey: ["candidate", "interviews"] }),
  });
  const [picking, setPicking] = useState<Interview | null>(null);

  const chooseSlot = async (slotId: number) => {
    if (!picking) return;
    try {
      const res = await chooseSlotMutation.mutateAsync({ id: picking.id, slotId });
      setPicking(null);
      Alert.alert("Time confirmed", res.message ?? "The calendar invite is on its way.");
    } catch (e: any) {
      // 409: someone else took it, or the employer changed the offer.
      setPicking(null);
      Alert.alert(
        "Time not available",
        e?.response?.data?.message ?? "That time is no longer available. Please pick another.",
      );
    }
  };

  const [rescheduleId, setRescheduleId] = useState<number | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(""); // YYYY-MM-DD
  const [rescheduleTime, setRescheduleTime] = useState(""); // HH:mm
  const [rescheduleReason, setRescheduleReason] = useState("");

  const [detail, setDetail] = useState<Interview | null>(null);

  const [declineId, setDeclineId] = useState<number | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const declineMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      candidateExtrasApi.interviews.declineSlots(id, reason),
    onSettled: () => qc.invalidateQueries({ queryKey: ["candidate", "interviews"] }),
  });
  const submitDecline = async () => {
    try {
      const res = await declineMutation.mutateAsync({
        id: declineId!,
        reason: declineReason.trim() || undefined,
      });
      setDeclineId(null);
      Alert.alert("Times declined", res.message ?? "The employer has been told.");
    } catch (e: any) {
      Alert.alert("Couldn't send", e?.response?.data?.message ?? "Please try again.");
    }
  };

  const submitReschedule = async () => {
    if (!rescheduleDate || !rescheduleTime) {
      Alert.alert("Pick a date and time", "Choose the new date and time you would like.");
      return;
    }
    // Local time on the candidate's device, sent as UTC.
    const [y, mo, d] = rescheduleDate.split("-").map(Number);
    const [hh, mi] = rescheduleTime.split(":").map(Number);
    const parsed = new Date(y, mo - 1, d, hh, mi);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      Alert.alert("Pick a future time", "The new time must be in the future.");
      return;
    }
    try {
      const res = await rescheduleMutation.mutateAsync({
        id: rescheduleId!,
        when: parsed.toISOString(),
        reason: rescheduleReason.trim() || undefined,
      });
      setRescheduleId(null);
      setRescheduleDate("");
      setRescheduleTime("");
      Alert.alert("Interview rescheduled", res.message ?? "The employer has been sent the new time.");
    } catch (e: any) {
      Alert.alert("Couldn't reschedule", e?.response?.data?.message ?? "Please try again.");
    }
  };

  const list = useMemo(() => {
    if (!data) return [];
    return tab === "upcoming" ? data.upcoming : data.past;
  }, [data, tab]);
  const awaiting = tab === "upcoming" ? data?.awaiting ?? [] : [];

  const handleCancel = (id: number) => {
    setCancelId(id);
    setCancelReason("");
  };

  return (
    <View className="flex-1 bg-background">
      {/* Tabs */}
      <View className="mx-4 mt-3 flex-row rounded-full border border-border bg-white p-1">
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              className="flex-1"
              onPress={() => setTab(t.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              {active ? (
                <LinearGradient
                  colors={gradients.cta}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ borderRadius: 999, paddingVertical: 9, alignItems: "center" }}
                >
                  <Text className="text-sm font-bold text-white">{t.label}</Text>
                </LinearGradient>
              ) : (
                <View className="items-center py-[9px]">
                  <Text className="text-sm font-semibold text-ink-muted">{t.label}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading interviews..." />
      ) : list.length === 0 && awaiting.length === 0 ? (
        <EmptyState
          icon={tab === "upcoming" ? "calendar-outline" : "time-outline"}
          title={tab === "upcoming" ? "No Upcoming Interviews" : "No Past Interviews"}
          description={
            tab === "upcoming"
              ? "When an employer schedules an interview, it'll show up here."
              : "Completed and cancelled interviews will appear here."
          }
        />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16, paddingBottom: tabBar.height + 16 }}
          ListHeaderComponent={
            awaiting.length ? (
              <View>
                {awaiting.map((i) => (
                  <PickTimeCard key={i.id} interview={i} onPick={() => setPicking(i)} />
                ))}
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <InterviewCard
              interview={item}
              onConfirm={(id) => confirmMutation.mutate(id)}
              onCancel={handleCancel}
              onReschedule={(id) => {
                setRescheduleId(id);
                setRescheduleDate("");
                setRescheduleTime("");
                setRescheduleReason("");
              }}
              onOpen={setDetail}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => refetch()}
              tintColor={colors.primary.DEFAULT}
            />
          }
        />
      )}

      <SlotPickerModal
        interview={picking}
        onClose={() => setPicking(null)}
        onChoose={chooseSlot}
        choosing={chooseSlotMutation.isPending}
        onDeclineAll={() => {
          const id = picking?.id ?? null;
          setPicking(null);
          setDeclineReason("");
          // iOS can't present a Modal while another is still animating out,
          // so open the decline dialog once the picker sheet has closed.
          setTimeout(() => setDeclineId(id), 450);
        }}
      />

      <InterviewDetailSheet interview={detail} onClose={() => setDetail(null)} />

      {/* Decline all offered times */}
      <KeyboardDialog visible={declineId !== null} onRequestClose={() => setDeclineId(null)}>
            <Text className="text-lg font-bold text-ink">None of these times work?</Text>
            <Text className="mt-1 text-sm text-ink-muted">
              This turns down the offered times and lets the employer know. Add a note if it helps (optional).
            </Text>
            <TextInput
              className="mt-4 min-h-[80px] rounded-xl border border-border bg-surface px-4 py-3 text-base text-ink"
              placeholder="e.g. Any weekday after 3pm suits me"
              placeholderTextColor="#6B7F94"
              value={declineReason}
              onChangeText={setDeclineReason}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />
            <View className="mt-4 flex-row">
              <View className="mr-2 flex-1">
                <Button title="Back" variant="outline" onPress={() => setDeclineId(null)} />
              </View>
              <View className="ml-2 flex-1">
                <Button title="Send" loading={declineMutation.isPending} onPress={submitDecline} />
              </View>
            </View>
      </KeyboardDialog>

      {/* Cancel modal */}
      <KeyboardDialog visible={cancelId !== null} onRequestClose={() => setCancelId(null)}>
            <Text className="text-lg font-bold text-ink">Cancel interview</Text>
            <Text className="mt-1 text-sm text-ink-muted">
              The employer will see your reason and the calendar invite will be withdrawn.
            </Text>
            <TextInput
              className="mt-4 min-h-[90px] rounded-xl border border-border bg-surface px-4 py-3 text-base text-ink"
              placeholder="Why are you cancelling?"
              placeholderTextColor="#6B7F94"
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />
            <View className="mt-4 flex-row">
              <View className="mr-2 flex-1">
                <Button title="Keep it" variant="outline" onPress={() => setCancelId(null)} />
              </View>
              <View className="ml-2 flex-1">
                <Button title="Cancel interview" variant="danger" loading={cancelMutation.isPending} onPress={submitCancel} />
              </View>
            </View>
      </KeyboardDialog>

      {/* Reschedule modal */}
      <KeyboardDialog visible={rescheduleId !== null} onRequestClose={() => setRescheduleId(null)}>
            <Text className="text-lg font-bold text-ink">Propose a new time</Text>
            <Text className="mt-1 text-sm text-ink-muted">Pick your preferred date and time.</Text>
            <View className="mt-4">
              <DatePicker
                label="Date"
                value={rescheduleDate}
                onChange={setRescheduleDate}
                minDate={new Date()}
                placeholder="Choose a date"
              />
              <Select
                label="Time"
                value={rescheduleTime}
                onChange={setRescheduleTime}
                options={TIME_OPTIONS}
                placeholder="Choose a time"
                icon="time-outline"
              />
            </View>
            <TextInput
              className="mt-3 rounded-xl border border-border bg-surface px-4 py-3.5 text-base text-ink"
              placeholder="Reason (optional)"
              placeholderTextColor="#6B7F94"
              value={rescheduleReason}
              onChangeText={setRescheduleReason}
              maxLength={500}
            />
            <View className="mt-4 flex-row">
              <View className="mr-2 flex-1">
                <Button title="Cancel" variant="outline" onPress={() => setRescheduleId(null)} />
              </View>
              <View className="ml-2 flex-1">
                <Button title="Submit" loading={rescheduleMutation.isPending} onPress={submitReschedule} />
              </View>
            </View>
      </KeyboardDialog>
    </View>
  );
}
