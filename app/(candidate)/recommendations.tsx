import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { candidateExtrasApi } from "../../src/api/candidateExtras";
import { Card, Badge, EmptyState, LoadingSpinner } from "../../src/components/ui";
import type { RecommendedJob } from "../../src/types/candidate";
import { ScreenHeader } from "../../src/components/form";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../src/theme/colors";

function scoreBadgeVariant(score?: number): "success" | "info" | "warning" | "gray" {
  if (score == null) return "gray";
  if (score >= 80) return "success";
  if (score >= 60) return "info";
  if (score >= 40) return "warning";
  return "gray";
}

function RecommendationCard({ job }: { job: RecommendedJob }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => router.push(`/(candidate)/job/${job.id}`)}
    >
      <Card className="mb-4" variant="elevated">
        <View className="flex-row items-start">
          <LinearGradient
            colors={gradients.logo}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: 46, height: 46, borderRadius: 15, alignItems: "center", justifyContent: "center", marginRight: 12 }}
          >
            <Text className="text-sm font-extrabold text-white">
              {(job.company_name || "?").slice(0, 2).toUpperCase()}
            </Text>
          </LinearGradient>
          <View className="flex-1">
            <Text className="text-base font-extrabold text-ink" numberOfLines={1}>
              {job.title}
            </Text>
            <Text className="text-sm text-ink-muted" numberOfLines={1}>
              {job.company_name}
            </Text>
          </View>
          {job.match_score != null && (
            <Badge text={`${job.match_score}% match`} variant={scoreBadgeVariant(job.match_score)} />
          )}
        </View>

        <View className="mt-3 flex-row flex-wrap gap-1.5">
          {job.location && (
            <View className="max-w-full flex-row items-center rounded-lg bg-primary/10 px-2.5 py-1">
              <Ionicons name="location" size={12} color={colors.primary.DEFAULT} />
              <Text className="ml-1 shrink text-xs font-semibold text-primary" numberOfLines={1}>{job.location}</Text>
            </View>
          )}
          {job.salary_label && (
            <View className="max-w-full flex-row items-center rounded-lg bg-success/10 px-2.5 py-1">
              <Ionicons name="cash" size={12} color={colors.success} />
              <Text className="ml-1 shrink text-xs font-semibold text-ink" numberOfLines={1}>{job.salary_label}</Text>
            </View>
          )}
          {job.posted_at && (
            <View className="max-w-full flex-row items-center rounded-lg bg-violet-light px-2.5 py-1">
              <Ionicons name="time" size={12} color={colors.violet.DEFAULT} />
              <Text className="ml-1 shrink text-xs font-semibold text-violet" numberOfLines={1}>
                Posted {formatDistanceToNow(new Date(job.posted_at), { addSuffix: true })}
              </Text>
            </View>
          )}
        </View>

        {job.match_reasons && job.match_reasons.length > 0 && (
          <View className="mt-3 flex-row flex-wrap gap-1.5">
            {job.match_reasons.slice(0, 3).map((reason, i) => (
              <Badge key={`${job.id}-reason-${i}`} text={reason} variant="primary" />
            ))}
          </View>
        )}
      </Card>
    </TouchableOpacity>
  );
}

export default function RecommendationsScreen() {
  const insets = useSafeAreaInsets();
  const { data, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["candidate", "recommendations"],
    queryFn: () => candidateExtrasApi.recommendations(),
  });

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader
        title="Recommended for you"
        subtitle="Jobs matched to your profile, skills and preferences"
      />

      {isLoading ? (
        <LoadingSpinner fullScreen message="Finding matches..." />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon="sparkles-outline"
          title="No recommendations yet"
          description="Complete your profile and skills to get personalized job matches."
          actionTitle="Update profile"
          onAction={() => router.push("/(candidate)/(tabs)/profile")}
        />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 16 }}
          renderItem={({ item }) => <RecommendationCard job={item} />}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => refetch()}
              tintColor={colors.primary.DEFAULT}
            />
          }
        />
      )}
    </View>
  );
}
