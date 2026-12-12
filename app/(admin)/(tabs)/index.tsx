import { View, Text, ScrollView, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "../../../src/stores/authStore";
import { Card, LoadingSpinner } from "../../../src/components/ui";
import { adminStatsApi, adminMonitorApi } from "../../../src/api/admin";
import type { SystemStats } from "../../../src/types/admin";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../../../src/components/ui/GradientHero";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";
import { colors, gradients } from "../../../src/theme/colors";

export default function AdminDashboard() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  useLightStatusBar();

  const statsQuery = useQuery({
    queryKey: ["admin", "system-stats"],
    queryFn: async () => {
      const res = await adminStatsApi.get();
      return (res.data.data ?? {}) as Partial<SystemStats>;
    },
  });

  const onlineQuery = useQuery({
    queryKey: ["admin", "online-users-count"],
    queryFn: async () => {
      const res = await adminMonitorApi.onlineUsersCount();
      return res.data.data?.count ?? 0;
    },
    refetchInterval: 30_000,
  });

  const isLoading = statsQuery.isLoading || onlineQuery.isLoading;
  const stats = statsQuery.data;

  const metrics = [
    {
      label: "Total Users",
      value: stats?.users_total ?? 0,
      icon: "people-outline" as const,
      gradient: gradients.cta,
    },
    {
      label: "Online Now",
      value: onlineQuery.data ?? stats?.online_users ?? 0,
      icon: "pulse-outline" as const,
      gradient: gradients.cta,
    },
    {
      label: "Active Jobs",
      value: (stats as any)?.jobs_active ?? 0,
      icon: "briefcase-outline" as const,
      gradient: gradients.cta,
    },
    {
      label: "New 24h",
      value: stats?.new_signups_24h ?? 0,
      icon: "trending-up-outline" as const,
      gradient: gradients.cta,
    },
  ];

  const refetchAll = () => {
    statsQuery.refetch();
    onlineQuery.refetch();
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      refreshControl={
        <RefreshControl
          refreshing={statsQuery.isRefetching || onlineQuery.isRefetching}
          onRefresh={refetchAll}
          tintColor={colors.primary.DEFAULT}
        />
      }
    >
      <GradientHero style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 56 }}>
        <View className="flex-row items-center justify-between">
          <View className="flex-1">
            <Text className="text-[24px] font-extrabold text-white" style={{ letterSpacing: -0.4 }}>
              Admin, {user?.first_name ?? "there"}
            </Text>
            <Text className="text-sm text-white/75">System overview</Text>
          </View>
          <View className="h-[46px] w-[46px] items-center justify-center rounded-full border border-white/15 bg-black/20">
            <Ionicons name="shield-checkmark-outline" size={22} color="#FFFFFF" />
          </View>
        </View>
      </GradientHero>

      {isLoading ? (
        <View className="-mt-10 mx-4">
          <Card>
            <LoadingSpinner message="Loading stats..." />
          </Card>
        </View>
      ) : (
        <View className="-mt-10 flex-row flex-wrap px-2.5">
          {metrics.map((m) => (
            <View key={m.label} className="w-1/2 p-1.5">
              <Card className="items-center py-5" variant="elevated">
                <LinearGradient
                  colors={m.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 8 }}
                >
                  <Ionicons name={m.icon} size={20} color="#FFFFFF" />
                </LinearGradient>
                <Text className="text-[26px] font-extrabold text-ink" style={{ letterSpacing: -0.5 }}>{m.value}</Text>
                <Text className="text-xs text-ink-muted">{m.label}</Text>
              </Card>
            </View>
          ))}
        </View>
      )}

      {(statsQuery.error || onlineQuery.error) && (
        <View className="mx-4 mt-6">
          <Card>
            <Text className="text-sm text-ink-muted">
              Some stats could not be loaded. Pull down to retry.
            </Text>
          </Card>
        </View>
      )}
    </ScrollView>
  );
}
