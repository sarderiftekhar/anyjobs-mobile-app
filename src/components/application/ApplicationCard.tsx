import { useMemo } from "react";
import { View, Text } from "react-native";
import Animated from "react-native-reanimated";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { PressableScale } from "../animation/PressableScale";
import { listItemEntering } from "../animation/entrance";
import type { Application, ApplicationStatus } from "../../types/application";
import { format } from "date-fns";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../theme/colors";

const STATUS_CONFIG: Record<ApplicationStatus, { variant: "primary" | "success" | "warning" | "danger" | "info" | "neutral"; label: string }> = {
  applied: { variant: "info", label: "Applied" },
  viewed: { variant: "primary", label: "Viewed" },
  shortlisted: { variant: "success", label: "Shortlisted" },
  interviewed: { variant: "warning", label: "Interviewed" },
  offered: { variant: "success", label: "Offered" },
  accepted: { variant: "success", label: "Accepted" },
  rejected: { variant: "danger", label: "Rejected" },
  withdrawn: { variant: "neutral", label: "Withdrawn" },
};

interface ApplicationCardProps {
  application: Application;
  index?: number;
  /** Staggered entrance on mount. Set false when a parent row animates instead. */
  animated?: boolean;
}

export function ApplicationCard({ application, index = 0, animated = true }: ApplicationCardProps) {
  const statusConfig = STATUS_CONFIG[application.status] ?? STATUS_CONFIG.applied;
  // Computed once: entering only applies on mount, so refetches never replay it.
  const entering = useMemo(() => (animated ? listItemEntering(index) : undefined), []);

  return (
    <Animated.View entering={entering}>
      <PressableScale className="mb-3" scaleTo={0.98} activeOpacity={0.9}>
        <Card animated={false} variant="elevated" className="rounded-3xl">
        {/* Company */}
        <View className="flex-row items-center">
          <LinearGradient
            colors={gradients.logo}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", marginRight: 12 }}
          >
            <Text className="text-sm font-extrabold text-white">
              {application.job.company.name.slice(0, 2).toUpperCase()}
            </Text>
          </LinearGradient>
          <Text className="flex-1 text-sm font-semibold text-ink-soft" numberOfLines={1}>
            {application.job.company.name}
          </Text>
          <Badge text={statusConfig.label} variant={statusConfig.variant} size="md" />
        </View>

        {/* Job title */}
        <Text className="mt-3 text-lg font-extrabold text-ink" numberOfLines={1} style={{ letterSpacing: -0.2 }}>
          {application.job.title}
        </Text>

        {/* Match score */}
        {application.match_score && (
          <View className="mt-2 flex-row items-center self-start rounded-full bg-violet-light px-2.5 py-1">
            <Ionicons name="star" size={13} color={colors.warning} />
            <Text className="ml-1 text-xs font-semibold text-violet">
              {application.match_score}% Match
            </Text>
          </View>
        )}

        {/* Dates */}
        <View className="mt-3 flex-row items-center justify-between border-t border-dashed border-border pt-3">
          <View className="flex-row items-center">
            <Ionicons name="calendar-outline" size={13} color={colors.ink.muted} />
            <Text className="ml-1.5 text-xs text-ink-muted">
              Applied: {format(new Date(application.applied_at), "MMM d, yyyy")}
            </Text>
          </View>
          <View className="h-7 w-7 items-center justify-center rounded-full bg-primary/10">
            <Ionicons name="chevron-forward" size={15} color={colors.primary.DEFAULT} />
          </View>
        </View>
        </Card>
      </PressableScale>
    </Animated.View>
  );
}
