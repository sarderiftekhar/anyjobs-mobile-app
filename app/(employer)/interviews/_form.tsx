// Shared form UI used by both schedule.tsx and reschedule/[id].tsx.
// Kept co-located under the route dir so the route group only exports
// default page components. This file is intentionally prefixed with `_`
// so expo-router ignores it as a route (leading-underscore convention).
import { useState } from "react";
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Input, Button, Card } from "../../../src/components/ui";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";
import type { InterviewType } from "../../../src/types/interview";
import { KEYBOARD_BEHAVIOR } from "../../../src/lib/keyboard";

export interface InterviewFormValues {
  title: string;
  type: InterviewType;
  scheduled_at: string; // ISO datetime
  duration: number;
  meeting_link?: string;
  location?: string;
  description?: string;
}

interface Props {
  initial?: Partial<InterviewFormValues>;
  submitLabel: string;
  showTitleField?: boolean; // hide on reschedule
  onSubmit: (values: InterviewFormValues) => void;
  submitting?: boolean;
}

const TYPES: InterviewType[] = ["video", "phone", "in-person"];

export function InterviewForm({
  initial,
  submitLabel,
  showTitleField = true,
  onSubmit,
  submitting,
}: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [type, setType] = useState<InterviewType>(initial?.type ?? "video");
  const [scheduledAt, setScheduledAt] = useState(initial?.scheduled_at ?? "");
  const [duration, setDuration] = useState(String(initial?.duration ?? 30));
  const [meetingLink, setMeetingLink] = useState(initial?.meeting_link ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");

  const handleSubmit = () => {
    if (showTitleField && !title.trim()) {
      return Alert.alert("Missing title", "Please enter an interview title.");
    }
    if (!scheduledAt.trim()) {
      return Alert.alert("Missing date", "Please enter a date/time (ISO 8601, e.g. 2026-05-10T14:00).");
    }
    const parsed = new Date(scheduledAt);
    if (isNaN(parsed.getTime())) {
      return Alert.alert("Invalid date", "Couldn't parse the date. Use ISO format: 2026-05-10T14:00");
    }
    if (parsed.getTime() <= Date.now()) {
      return Alert.alert("Invalid date", "Scheduled time must be in the future.");
    }
    const durationNum = parseInt(duration, 10);
    if (!durationNum || durationNum < 15 || durationNum > 480) {
      return Alert.alert("Invalid duration", "Duration must be 15-480 minutes.");
    }
    if (type === "video" && !meetingLink.trim()) {
      return Alert.alert("Meeting link required", "Video interviews require a meeting link.");
    }
    onSubmit({
      title: title.trim(),
      type,
      scheduled_at: parsed.toISOString(),
      duration: durationNum,
      meeting_link: meetingLink.trim() || undefined,
      location: location.trim() || undefined,
      description: description.trim() || undefined,
    });
  };

  return (
    // Lifts the form above the keyboard so the lower fields and the submit
    // button can be scrolled into view; drag the form to dismiss the keyboard
    // (number pads have no return key).
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} className="flex-1">
    <ScrollView
      keyboardDismissMode="on-drag"
      className="flex-1"
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      keyboardShouldPersistTaps="handled"
    >
      <Card variant="elevated" className="p-5">
      {showTitleField && (
        <Input
          label="Title"
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Technical screen with Jane"
        />
      )}

      <Text className="mb-1.5 text-sm font-medium text-ink">Type</Text>
      <View className="mb-4 flex-row gap-2">
        {TYPES.map((t) => {
          const active = type === t;
          const label = t === "in-person" ? "In-person" : t.charAt(0).toUpperCase() + t.slice(1);
          const icon = t === "video" ? "videocam" : t === "phone" ? "call" : "location";
          return (
            <TouchableOpacity
              key={t}
              className="flex-1"
              activeOpacity={0.85}
              onPress={() => setType(t)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              {active ? (
                <LinearGradient
                  colors={gradients.cta}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[{ borderRadius: 16, paddingVertical: 12, alignItems: "center" }, shadows.brand]}
                >
                  <Ionicons name={icon} size={20} color="#FFFFFF" />
                  <Text className="mt-1 text-xs font-bold text-white">{label}</Text>
                </LinearGradient>
              ) : (
                <View className="items-center rounded-2xl border border-border bg-background py-3">
                  <Ionicons name={`${icon}-outline` as any} size={20} color={colors.ink.muted} />
                  <Text className="mt-1 text-xs font-semibold text-ink-soft">{label}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <Input
        label="Date & time (ISO)"
        value={scheduledAt}
        onChangeText={setScheduledAt}
        placeholder="2026-05-10T14:00"
        autoCapitalize="none"
        icon="calendar-outline"
      />

      <Input
        label="Duration (minutes)"
        value={duration}
        onChangeText={setDuration}
        keyboardType="number-pad"
        placeholder="30"
        icon="time-outline"
      />

      {type === "video" && (
        <Input
          label="Meeting link"
          value={meetingLink}
          onChangeText={setMeetingLink}
          placeholder="https://meet.google.com/..."
          autoCapitalize="none"
          keyboardType="url"
          icon="videocam-outline"
        />
      )}

      {type === "in-person" && (
        <Input
          label="Location"
          value={location}
          onChangeText={setLocation}
          placeholder="123 Main St, Office 4B"
          icon="location-outline"
        />
      )}

      <Input
        label="Notes (optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="Any prep details or agenda"
        multiline
        numberOfLines={4}
        style={{ minHeight: 80, textAlignVertical: "top" }}
      />
      </Card>

      <Button
        title={submitLabel}
        onPress={handleSubmit}
        loading={submitting}
        size="lg"
        className="mt-5"
      />
    </ScrollView>
    </KeyboardAvoidingView>
  );
}
