import { View, Text, ScrollView, TouchableOpacity, Share, Alert } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useJobDetail } from "../../../src/hooks/useJobs";
import {
  Card,
  Badge,
  Button,
  LoadingSpinner,
  ScreenHero,
  HeroIconButton,
  InfoTile,
  InfoTileGrid,
  SectionCard,
  BulletList,
} from "../../../src/components/ui";
import { colors } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";
import { formatDistanceToNow } from "date-fns";
import { config } from "../../../src/constants/config";
import { useBottomBarPadding } from "../../../src/hooks/useBottomBarPadding";
import { formatSalary } from "../../../src/lib/salary";
import { RevealText } from "../../../src/components/ui/RevealText";
import { WaveItem } from "../../../src/components/animation/WaveItem";

export default function PublicJobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const bottomBarPadding = useBottomBarPadding();
  const jobId = parseInt(id!, 10);

  const { data: job, isLoading, isError } = useJobDetail(jobId);

  const goToLogin = (action: string) => {
    Alert.alert(
      "Sign in required",
      `Create an account or sign in to ${action} this job.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sign in", onPress: () => router.push("/(auth)/login") },
        { text: "Sign up", onPress: () => router.push("/(auth)/register") },
      ]
    );
  };

  const handleShare = async () => {
    if (!job) return;
    await Share.share({
      message: `Check out this job: ${job.title} at ${job.company.name}\n${config.WEB_URL}/jobs/${job.id}`,
    });
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <LoadingSpinner fullScreen message="Loading job..." />
      </View>
    );
  }

  if (isError || !job) {
    return (
      <View
        className="flex-1 items-center justify-center bg-white"
        style={{ paddingTop: insets.top }}
      >
        <Text className="text-ink-muted">Failed to load job details.</Text>
        <Button
          title="Go Back"
          variant="outline"
          className="mt-4"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  const salaryText = formatSalary(job.salary, "long");

  const postedAgo = job.posted_at
    ? formatDistanceToNow(new Date(job.posted_at), { addSuffix: true })
    : "";

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <ScreenHero
          onBack={() =>
            router.canGoBack() ? router.back() : router.replace("/(public)/jobs")
          }
          actions={
            <>
              <HeroIconButton icon="heart-outline" accessibilityLabel="Save job" onPress={() => goToLogin("save")} />
              <HeroIconButton icon="share-outline" accessibilityLabel="Share job" onPress={handleShare} />
            </>
          }
        >
          <View className="mt-6 flex-row items-center">
            <View className="mr-3 h-14 w-14 items-center justify-center rounded-2xl bg-white" style={shadows.card}>
              <Text className="text-base font-bold text-primary">
                {job.company.name.slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold text-white" numberOfLines={1}>
                {job.company.name}
              </Text>
              {job.company.industry && (
                <Text className="text-xs text-white/60" numberOfLines={1}>
                  {job.company.industry}
                </Text>
              )}
            </View>
          </View>

          <View className="mt-4">
            <RevealText className="text-2xl font-bold leading-8 text-white" text={job.title} delay={260} />
          </View>

          {(job.is_featured || job.is_urgent) && (
            <View className="mt-3 flex-row gap-2">
              {job.is_featured && (
                <View className="flex-row items-center rounded-full border border-white/10 bg-black/20 px-3 py-1">
                  <Ionicons name="star" size={12} color={colors.warning} />
                  <Text className="ml-1 text-xs font-semibold text-white">Featured</Text>
                </View>
              )}
              {job.is_urgent && (
                <View className="flex-row items-center rounded-full border border-white/10 bg-black/20 px-3 py-1">
                  <Ionicons name="flash" size={12} color={colors.danger} />
                  <Text className="ml-1 text-xs font-semibold text-white">Urgent Hiring</Text>
                </View>
              )}
            </View>
          )}
        </ScreenHero>

        <Card className="-mt-9 mx-4" variant="elevated">
          <InfoTileGrid>
            <InfoTile icon="location" label="Location" value={job.location} wide />
            {salaryText && <InfoTile icon="cash" label="Salary" value={salaryText} tone="success" wide />}
            <InfoTile icon="briefcase" label="Job type" value={job.job_type.join(", ")} />
            <InfoTile icon="laptop-outline" label="Work setup" value={job.work_arrangement} />
            {job.experience_level && (
              <InfoTile icon="trending-up" label="Experience" value={job.experience_level} />
            )}
            <InfoTile icon="calendar" label="Posted" value={postedAgo} tone="neutral" />
          </InfoTileGrid>
        </Card>

        <View className="px-4">
          {job.skills.length > 0 && (
            <View className="mt-4 flex-row flex-wrap gap-2">
              {job.skills.map((skill, i) => (
                <WaveItem key={skill} index={i} delay={420}>
                  <Badge text={skill} variant="primary" size="md" />
                </WaveItem>
              ))}
            </View>
          )}

          <SectionCard title="About this role" icon="document-text-outline">
            <Text className="text-sm leading-6 text-ink-soft">{job.description}</Text>
          </SectionCard>

          {job.requirements && job.requirements.length > 0 && (
            <SectionCard title="Requirements" icon="list-outline">
              <BulletList items={job.requirements} />
            </SectionCard>
          )}

          {job.benefits && job.benefits.length > 0 && (
            <SectionCard title="Benefits" icon="gift-outline">
              <BulletList items={job.benefits} variant="check" />
            </SectionCard>
          )}

          <SectionCard title={`About ${job.company.name}`} icon="business-outline">
            <InfoTileGrid>
              {job.company.industry && (
                <InfoTile icon="layers-outline" label="Industry" value={job.company.industry} tone="neutral" />
              )}
              {job.company.size && (
                <InfoTile icon="people-outline" label="Size" value={job.company.size} tone="neutral" />
              )}
              {job.company.website && (
                <InfoTile icon="globe-outline" label="Website" value={job.company.website} wide />
              )}
            </InfoTileGrid>
          </SectionCard>
        </View>
      </ScrollView>

      {/* Sticky apply bar — auth-gated */}
      <View
        className="rounded-t-3xl bg-white px-4 pt-4"
        style={[shadows.tab, { paddingBottom: bottomBarPadding }]}
      >
        <View style={{ alignSelf: "center", width: "100%", maxWidth: 480 }}>
          <Button
            title="Sign in to Apply"
            size="lg"
            morph
            icon={<Ionicons name="log-in-outline" size={18} color="#fff" />}
            onPress={() => goToLogin("apply for")}
          />
        </View>
      </View>
    </View>
  );
}
