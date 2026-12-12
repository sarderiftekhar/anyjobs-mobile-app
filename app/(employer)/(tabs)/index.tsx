import { View, Text, ScrollView, RefreshControl } from "react-native";
import Animated from "react-native-reanimated";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "../../../src/stores/authStore";
import { useEmployerDashboard } from "../../../src/hooks/useEmployer";
import { useUnreadNotificationCount } from "../../../src/hooks/useNotifications";
import { Card, Button, Avatar, LoadingSpinner } from "../../../src/components/ui";
import { PressableScale } from "../../../src/components/animation/PressableScale";
import { listItemEntering } from "../../../src/components/animation/entrance";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../../../src/components/ui/GradientHero";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";

export default function EmployerDashboard() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const { data: dashboard, isLoading, refetch, isRefetching } = useEmployerDashboard();
  const { data: unreadCount } = useUnreadNotificationCount();
  useLightStatusBar();

  const metrics = [
    { label: "Active Jobs", value: dashboard?.active_jobs ?? 0, icon: "briefcase-outline" as const, gradient: gradients.cta, route: "/(employer)/(tabs)/jobs" as const },
    { label: "Applicants", value: dashboard?.total_applicants ?? 0, icon: "people-outline" as const, gradient: gradients.cta, route: "/(employer)/(tabs)/applicants" as const },
    { label: "New Today", value: dashboard?.new_today ?? 0, icon: "trending-up-outline" as const, gradient: gradients.cta, route: "/(employer)/(tabs)/applicants" as const },
    { label: "Interviews", value: dashboard?.interviews_this_week ?? 0, icon: "calendar-outline" as const, gradient: gradients.cta, route: "/(employer)/interviews" as const },
  ];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.primary.DEFAULT} />
      }
    >
      {/* Gradient greeting hero */}
      <GradientHero style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 56 }}>
        <View className="flex-row items-center justify-between">
          <View className="flex-1">
            <Text className="text-sm font-medium text-white/75">Welcome back</Text>
            <Text className="text-[28px] font-extrabold text-white" style={{ letterSpacing: -0.4 }}>
              {user?.first_name ?? "there"}
            </Text>
            <Text className="mt-0.5 text-xs text-white/75">Here's your hiring overview</Text>
          </View>
          <PressableScale
            className="relative h-[46px] w-[46px] items-center justify-center rounded-full border border-white/15 bg-black/20"
            onPress={() => router.push("/(employer)/notifications")}
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
            {(unreadCount ?? 0) > 0 && (
              <View className="absolute -right-1 -top-1 h-5 w-5 items-center justify-center rounded-full bg-danger border-2 border-brand-navy">
                <Text className="text-[10px] font-bold text-white">
                  {unreadCount! > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            )}
          </PressableScale>
        </View>
      </GradientHero>

      {/* Metrics grid — overlaps hero edge */}
      {isLoading ? (
        <View className="-mt-10 mx-4">
          <Card>
            <LoadingSpinner message="Loading dashboard..." />
          </Card>
        </View>
      ) : (
        <View className="-mt-10 mx-4">
          <View className="-mx-1.5 flex-row flex-wrap">
            {metrics.map((m, i) => (
              <View key={m.label} className="w-1/2 p-1.5">
                <Animated.View entering={listItemEntering(i)}>
                <PressableScale
                  activeOpacity={0.85}
                  scaleTo={0.96}
                  onPress={() => router.push(m.route)}
                  className="rounded-3xl border border-border bg-surface px-4 py-3.5"
                  style={shadows.cardHover}
                  accessibilityRole="button"
                >
                  <View className="flex-row items-center justify-between">
                    <LinearGradient
                      colors={m.gradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{ width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" }}
                    >
                      <Ionicons name={m.icon} size={19} color="#FFFFFF" />
                    </LinearGradient>
                    <View className="h-7 w-7 items-center justify-center rounded-full bg-background">
                      <Ionicons name="chevron-forward" size={14} color={colors.ink.muted} />
                    </View>
                  </View>
                  <Text className="mt-3 text-[26px] font-extrabold text-ink" style={{ letterSpacing: -0.5 }}>{m.value}</Text>
                  <Text className="text-xs font-medium text-ink-muted">{m.label}</Text>
                </PressableScale>
                </Animated.View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Quick actions */}
      <View className="px-4 pt-4">
        <View className="mb-3 flex-row items-center"><Ionicons name="flash" size={18} color={colors.violet.DEFAULT} /><Text className="ml-2 text-[17px] font-extrabold text-ink" style={{ letterSpacing: -0.3 }}>Quick Actions</Text></View>
        <Button
          title="Post New Job"
          size="lg"
          icon={<Ionicons name="add" size={20} color="#FFFFFF" />}
          onPress={() => router.push("/(employer)/job/create")}
        />
        <View className="mt-3 flex-row gap-3">
          <Button
            title="Browse Talent"
            variant="outline"
            size="sm"
            style={{ flex: 1 }}
            icon={<Ionicons name="search-outline" size={16} color={colors.primary.DEFAULT} />}
            onPress={() => router.push("/(employer)/talent")}
          />
          <Button
            title="Analytics"
            variant="outline"
            size="sm"
            style={{ flex: 1 }}
            icon={<Ionicons name="bar-chart-outline" size={16} color={colors.primary.DEFAULT} />}
            onPress={() => router.push("/(employer)/analytics")}
          />
        </View>
      </View>

      {/* Recent applications */}
      <View className="px-4 pt-6">
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-row items-center"><Ionicons name="sparkles" size={18} color={colors.violet.DEFAULT} /><Text className="ml-2 text-[17px] font-extrabold text-ink" style={{ letterSpacing: -0.3 }}>Recent Applications</Text></View>
          <PressableScale
            onPress={() => router.push("/(employer)/(tabs)/applicants")}
            activeOpacity={0.6}
            accessibilityRole="link"
          >
            <View className="rounded-full bg-primary-light px-3 py-1"><Text className="text-xs font-bold text-primary">See all</Text></View>
          </PressableScale>
        </View>

        {dashboard?.recent_applications && dashboard.recent_applications.length > 0 ? (
          <Card delay={120}>
            {dashboard.recent_applications.map((app, i) => (
              <PressableScale
                key={app.id}
                className={`flex-row items-center py-3 ${
                  i > 0 ? "border-t border-border" : ""
                }`}
                onPress={() => router.push(`/(employer)/applicant/${app.id}`)}
                scaleTo={0.985}
                activeOpacity={0.7}
                accessibilityRole="button"
              >
                <Avatar name={app.candidate_name} uri={app.candidate_avatar} size="md" />
                <View className="ml-3 flex-1">
                  <Text className="text-sm font-semibold text-ink">
                    {app.candidate_name}
                  </Text>
                  <Text className="text-xs text-ink-muted">{app.job_title}</Text>
                </View>
                <View className="items-end">
                  <View className="flex-row items-center rounded-full bg-violet-light px-2 py-0.5">
                    <Ionicons name="star" size={11} color="#F59E0B" />
                    <Text className="ml-1 text-xs font-bold text-violet">
                      {app.match_score}%
                    </Text>
                  </View>
                  <Text className="text-[10px] text-ink-muted">
                    {new Date(app.applied_at).toLocaleDateString()}
                  </Text>
                </View>
              </PressableScale>
            ))}
          </Card>
        ) : (
          <Card delay={120}>
            <Text className="text-center text-sm text-ink-muted">
              No recent applications. Post a job to start receiving applicants.
            </Text>
          </Card>
        )}
      </View>

      {/* Upcoming interviews */}
      <View className="px-4 pt-6">
        <View className="mb-3 flex-row items-center">
          <Ionicons name="calendar" size={18} color={colors.violet.DEFAULT} />
          <Text className="ml-2 text-[17px] font-extrabold text-ink" style={{ letterSpacing: -0.3 }}>
            Upcoming Interviews
          </Text>
        </View>
        {dashboard?.upcoming_interviews && dashboard.upcoming_interviews.length > 0 ? (
          <Card delay={180}>
            {dashboard.upcoming_interviews.map((interview, i) => (
              <View
                key={interview.id}
                className={`flex-row items-center py-3 ${
                  i > 0 ? "border-t border-border" : ""
                }`}
              >
                <LinearGradient
                  colors={gradients.cta}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center", marginRight: 12 }}
                >
                  <Ionicons
                    name={
                      interview.type === "video"
                        ? "videocam-outline"
                        : interview.type === "phone"
                          ? "call-outline"
                          : "location-outline"
                    }
                    size={18}
                    color="#FFFFFF"
                  />
                </LinearGradient>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-ink">
                    {interview.candidate_name}
                  </Text>
                  <Text className="text-xs text-ink-muted">{interview.job_title}</Text>
                </View>
                <View className="items-end">
                  <Text className="text-xs font-medium text-ink">
                    {new Date(interview.scheduled_at).toLocaleDateString()}
                  </Text>
                  <Text className="text-[10px] text-ink-muted capitalize">
                    {interview.type}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        ) : (
          <Card delay={180}>
            <Text className="text-center text-sm text-ink-muted">
              No upcoming interviews scheduled.
            </Text>
          </Card>
        )}
      </View>
    </ScrollView>
  );
}
