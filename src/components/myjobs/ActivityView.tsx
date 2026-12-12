import { View, Text, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { EmptyState, LoadingSpinner } from "../../components/ui";
import { useCandidateTabBar } from "../../hooks/useCandidateTabBar";
import { useActivities } from "../../hooks/useCareer";
import type { ActivityItem } from "../../types/profileExtras";
import { LinearGradient } from "expo-linear-gradient";
import { gradients } from "../../theme/colors";
import { shadows } from "../../theme/shadows";

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  briefcase: "briefcase-outline",
  user: "person-outline",
  search: "search-outline",
  calendar: "calendar-outline",
  mail: "mail-outline",
};

function timeAgo(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return "";
  const mins = Math.floor((Date.now() - d) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function Row({ a, last }: { a: ActivityItem; last?: boolean }) {
  return (
    <View className="flex-row items-start">
      {/* Timeline rail: gradient node + connector line */}
      <View className="mr-3 items-center self-stretch">
        <LinearGradient
          colors={gradients.cta}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" }}
        >
          <Ionicons name={ICONS[a.icon ?? ""] ?? "ellipse-outline"} size={18} color="#FFFFFF" />
        </LinearGradient>
        {!last && <View className="mt-1 w-0.5 flex-1 rounded-full bg-violet/15" />}
      </View>
      <View className={`flex-1 rounded-2xl border border-border bg-surface p-3.5 ${last ? "" : "mb-3"}`} style={shadows.card}>
        <View className="flex-row items-start justify-between">
          <Text className="flex-1 text-sm font-bold text-ink">{a.title}</Text>
          <View className="ml-2 rounded-full bg-violet-light px-2 py-0.5">
            <Text className="text-[11px] font-semibold text-violet">{timeAgo(a.date)}</Text>
          </View>
        </View>
        {a.description && <Text className="mt-1 text-sm text-ink-muted">{a.description}</Text>}
      </View>
    </View>
  );
}

/** Activity segment of My Jobs: recent applications, searches and updates. */
export function ActivityView() {
  const tabBar = useCandidateTabBar();
  const { data, isLoading } = useActivities();
  const items = data?.data ?? [];

  return (
    <View className="flex-1 bg-background">
      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading your activity..." />
      ) : items.length === 0 ? (
        <EmptyState icon="pulse-outline" title="No activity yet" description="Your applications, searches and updates will show up here." />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: tabBar.height + 16 }}>
          {items.map((a, i) => (
            <Row key={a.id} a={a} last={i === items.length - 1} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}
