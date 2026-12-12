import { View, Text, FlatList, TouchableOpacity, Alert, Switch, RefreshControl } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resumeAlertsApi } from "../../../src/api/resumeAlerts";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
} from "../../../src/components/ui";
import type { ResumeAlert } from "../../../src/types/resumeAlert";
import { ScreenHeader, HeaderIconButton } from "../../../src/components/form";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";

export default function ResumeAlertsScreen() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ["resume-alerts"],
    queryFn: () => resumeAlertsApi.list(),
  });

  const toggleMutation = useMutation({
    mutationFn: (alert: ResumeAlert) => resumeAlertsApi.toggle(alert.id, alert),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["resume-alerts"] }),
    onError: () => Alert.alert("Error", "Could not update alert."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => resumeAlertsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["resume-alerts"] }),
    onError: () => Alert.alert("Error", "Could not delete alert."),
  });

  const confirmDelete = (alert: ResumeAlert) => {
    Alert.alert(
      "Delete alert?",
      `This will permanently remove "${alert.alert_name}".`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteMutation.mutate(alert.id),
        },
      ]
    );
  };

  const alerts = data ?? [];

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <ScreenHeader
        title="Resume Alerts"
        right={
          <HeaderIconButton
            icon="add"
            accessibilityLabel="Create alert"
            onPress={() => router.push("/(employer)/resume-alerts/create")}
          />
        }
      />

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading alerts..." />
      ) : isError ? (
        <EmptyState
          icon="alert-circle-outline"
          title="Couldn't load alerts"
          actionTitle="Retry"
          onAction={() => refetch()}
        />
      ) : alerts.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <EmptyState
            icon="notifications-off-outline"
            title="No resume alerts yet"
            description="Set up alerts to get notified when candidates matching your criteria become available."
            actionTitle="Create Alert"
            onAction={() => router.push("/(employer)/resume-alerts/create")}
          />
        </View>
      ) : (
        <FlatList
          data={alerts}
          keyExtractor={(a) => a.id.toString()}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => refetch()}
              tintColor={colors.primary.DEFAULT}
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.7}
              className="mb-3"
              onPress={() =>
                router.push(`/(employer)/resume-alerts/${item.id}`)
              }
            >
              <Card variant="elevated">
                <View className="flex-row items-start">
                  <LinearGradient
                    colors={item.is_active ? gradients.cta : (["#CBD3DD", "#B8C2CE"] as const)}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", marginRight: 12 }}
                  >
                    <Ionicons name="notifications" size={20} color="#FFFFFF" />
                  </LinearGradient>
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-ink">
                      {item.alert_name}
                    </Text>
                    {item.job_title ? (
                      <Text className="text-sm text-ink-muted">
                        {item.job_title}
                      </Text>
                    ) : null}
                    <View className="mt-2 flex-row flex-wrap gap-1.5">
                      <Badge
                        text={frequencyLabel(item.email_frequency)}
                        variant="info"
                      />
                      {item.location ? (
                        <Badge text={item.location} variant="gray" />
                      ) : null}
                      {item.experience_level ? (
                        <Badge
                          text={item.experience_level}
                          variant="gray"
                        />
                      ) : null}
                    </View>
                  </View>
                  <Switch
                    value={item.is_active}
                    onValueChange={() => toggleMutation.mutate(item)}
                    trackColor={{ false: colors.border, true: colors.violet.DEFAULT }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View className="mt-4 flex-row items-center justify-between border-t border-border pt-3">
                  <TouchableOpacity
                    className="flex-row items-center rounded-full bg-primary/10 px-3 py-1.5"
                    onPress={() =>
                      router.push(
                        `/(employer)/resume-alerts/matches/${item.id}`
                      )
                    }
                  >
                    <Ionicons name="people" size={14} color={colors.primary.DEFAULT} />
                    <Text className="ml-1 text-xs font-semibold text-primary">
                      {item.matches_count ?? 0} matches
                    </Text>
                  </TouchableOpacity>

                  <View className="flex-row items-center gap-2">
                    <TouchableOpacity
                      className="h-9 w-9 items-center justify-center rounded-full bg-violet-light"
                      onPress={() =>
                        router.push(`/(employer)/resume-alerts/${item.id}`)
                      }
                    >
                      <Ionicons
                        name="create-outline"
                        size={17}
                        color={colors.violet.DEFAULT}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="h-9 w-9 items-center justify-center rounded-full bg-danger/10"
                      onPress={() => confirmDelete(item)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={17}
                        color={colors.danger}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          )}
          ListFooterComponent={
            <Button
              title="Create New Alert"
              className="mt-2"
              icon={<Ionicons name="add" size={18} color="#FFFFFF" />}
              onPress={() => router.push("/(employer)/resume-alerts/create")}
            />
          }
        />
      )}
    </View>
  );
}

function frequencyLabel(f: string) {
  switch (f) {
    case "instant":
      return "Instant";
    case "daily":
      return "Daily";
    case "weekly":
      return "Weekly";
    default:
      return f;
  }
}
