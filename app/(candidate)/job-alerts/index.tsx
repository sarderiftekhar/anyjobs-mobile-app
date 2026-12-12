import { View, Text, ScrollView, TouchableOpacity, Alert } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Card, Badge, EmptyState, LoadingSpinner } from "../../../src/components/ui";
import { ScreenHeader, ToggleRow } from "../../../src/components/form";
import { useJobAlerts, useToggleJobAlert, useDeleteJobAlert } from "../../../src/hooks/useJobAlerts";
import type { JobAlert } from "../../../src/types/profileExtras";
import { LinearGradient } from "expo-linear-gradient";
import { gradients } from "../../../src/theme/colors";

const labelize = (v: string) => v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function summary(a: JobAlert): string {
  const parts: string[] = [];
  if (a.keywords) parts.push(a.keywords);
  if (a.location) parts.push(a.location);
  if (a.job_types?.length) parts.push(a.job_types.map(labelize).join(", "));
  return parts.join(" · ") || "All matching jobs";
}

export default function JobAlertsScreen() {
  const insets = useSafeAreaInsets();
  const { data: alerts, isLoading } = useJobAlerts();
  const toggle = useToggleJobAlert();
  const remove = useDeleteJobAlert();

  const confirmDelete = (a: JobAlert) =>
    Alert.alert("Delete alert", `Delete "${a.name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => remove.mutate(a.id) },
    ]);

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader
          title="Job Alerts"
          right={
            <TouchableOpacity onPress={() => router.push("/(candidate)/job-alerts/new")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="add-circle" size={30} color="#FFFFFF" />
            </TouchableOpacity>
          }
        />
      </View>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading alerts..." />
      ) : !alerts || alerts.length === 0 ? (
        <EmptyState
          icon="notifications-outline"
          satellites={["search-outline", "briefcase-outline"]}
          title="No job alerts yet"
          description="Create an alert and we'll notify you when matching jobs are posted."
          actionTitle="Create alert"
          onAction={() => router.push("/(candidate)/job-alerts/new")}
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}>
          {alerts.map((a) => (
            <Card key={a.id} className="mb-4" variant="elevated" animated={false}>
              <TouchableOpacity onPress={() => router.push(`/(candidate)/job-alerts/${a.id}`)}>
                <View className="flex-row items-center justify-between">
                  <LinearGradient
                    colors={gradients.cta}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center", marginRight: 12 }}
                  >
                    <Ionicons name="notifications" size={18} color="#FFFFFF" />
                  </LinearGradient>
                  <Text className="flex-1 text-base font-extrabold text-ink" numberOfLines={1}>{a.name}</Text>
                  <Badge text={labelize(a.frequency)} variant="info" />
                </View>
                <Text className="mt-1 text-sm text-ink-muted" numberOfLines={2}>{summary(a)}</Text>
              </TouchableOpacity>
              <View className="mt-3 border-t border-border pt-1">
                <ToggleRow label="Active" value={a.is_active} onValueChange={() => toggle.mutate(a.id)} />
              </View>
              <View className="mt-1 flex-row">
                <TouchableOpacity className="mr-3 flex-row items-center rounded-full bg-primary/10 px-3 py-1.5" onPress={() => router.push(`/(candidate)/job-alerts/${a.id}`)}>
                  <Ionicons name="create-outline" size={16} color="#0064EC" />
                  <Text className="ml-1 text-sm font-semibold text-primary">Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity className="flex-row items-center rounded-full bg-danger/10 px-3 py-1.5" onPress={() => confirmDelete(a)}>
                  <Ionicons name="trash-outline" size={16} color="#EF4444" />
                  <Text className="ml-1 text-sm font-semibold text-danger">Delete</Text>
                </TouchableOpacity>
              </View>
            </Card>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
