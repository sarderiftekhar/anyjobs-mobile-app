import { View, Text, ScrollView, TouchableOpacity, Share, Alert } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useJobDetail, useSaveJob, useUnsaveJob } from "../../../src/hooks/useJobs";
import { jobsApi } from "../../../src/api/jobs";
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
import { MatchScoreCard } from "../../../src/components/ai/MatchScoreCard";
import { formatDistanceToNow } from "date-fns";
import { applyButtonTitle, openOutsideApply } from "../../../src/lib/applyRoute";
import { config } from "../../../src/constants/config";
import { useBottomBarPadding } from "../../../src/hooks/useBottomBarPadding";
import { formatSalary } from "../../../src/lib/salary";
import { RevealText } from "../../../src/components/ui/RevealText";
import { WaveItem } from "../../../src/components/animation/WaveItem";

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const bottomBarPadding = useBottomBarPadding();
  const jobId = parseInt(id!, 10);

  const { data: job, isLoading, isError } = useJobDetail(jobId);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const saveJob = useSaveJob();
  const unsaveJob = useUnsaveJob();

  const handleSave = () => {
    if (!job) return;
    if (job.is_saved) unsaveJob.mutate(job.id);
    else saveJob.mutate(job.id);
  };

  const handleShare = async () => {
    if (!job) return;
    await Share.share({
      message: `Check out this job: ${job.title} at ${job.company.name}\n${config.WEB_URL}/jobs/${job.id}`,
    });
  };

  const submitReport = async (reason: string) => {
    if (!job) return;
    try {
      await jobsApi.report(job.id, reason);
      Alert.alert("Reported", "Thanks — we'll review this job.");
    } catch {
      Alert.alert("Error", "Couldn't submit the report. Please try again.");
    }
  };

  const handleReport = () => {
    Alert.alert("Report job", "Why are you reporting this job?", [
      { text: "Spam", onPress: () => submitReport("spam") },
      { text: "Scam or fraud", onPress: () => submitReport("scam") },
      { text: "Misleading", onPress: () => submitReport("misleading") },
      { text: "Cancel", style: "cancel" },
    ]);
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
      <View className="flex-1 items-center justify-center bg-white" style={{ paddingTop: insets.top }}>
        <Text className="text-ink-muted">Failed to load job details.</Text>
        <Button title="Go Back" variant="outline" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  const salaryText = formatSalary(job.salary, "long");

  const postedAgo = job.posted_at
    ? formatDistanceToNow(new Date(job.posted_at), { addSuffix: true })
    : "";

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {/* Navy hero — back/save/share/report + company + title */}
        <ScreenHero
          scrollY={scrollY}
          actions={
            <>
              <HeroIconButton
                icon={job.is_saved ? "heart" : "heart-outline"}
                color={job.is_saved ? colors.danger : undefined}
                accessibilityLabel={job.is_saved ? "Remove from saved" : "Save job"}
                onPress={handleSave}
              />
              <HeroIconButton icon="share-outline" accessibilityLabel="Share job" onPress={handleShare} />
              <HeroIconButton icon="flag-outline" accessibilityLabel="Report job" onPress={handleReport} />
            </>
          }
        >
          {/* Company logo + name */}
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

          {/* Title */}
          <View className="mt-4">
            <RevealText className="text-2xl font-bold leading-8 text-white" text={job.title} delay={260} />
          </View>

          {/* Featured / Urgent */}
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

        {/* Fact grid — overlaps the hero edge */}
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
            {job.application_deadline && (
              <InfoTile
                icon="alarm"
                label="Deadline"
                value={new Date(job.application_deadline).toLocaleDateString()}
                tone="danger"
              />
            )}
          </InfoTileGrid>
        </Card>

        {/* Body content — padded */}
        <View className="px-4">

        {/* Skills */}
        {job.skills.length > 0 && (
          <View className="mt-4 flex-row flex-wrap gap-2">
            {job.skills.map((skill, i) => (
              <WaveItem key={skill} index={i} delay={420}>
                <Badge text={skill} variant="primary" size="md" />
              </WaveItem>
            ))}
          </View>
        )}

        {/* AI match score */}
        <MatchScoreCard jobId={job.id} />

        {/* Description */}
        <SectionCard title="About this role" icon="document-text-outline">
          <Text className="text-sm leading-6 text-ink-soft">{job.description}</Text>
        </SectionCard>

        {/* Requirements */}
        {job.requirements && job.requirements.length > 0 && (
          <SectionCard title="Requirements" icon="list-outline">
            <BulletList items={job.requirements} />
          </SectionCard>
        )}

        {/* Responsibilities */}
        {job.responsibilities && job.responsibilities.length > 0 && (
          <SectionCard title="Responsibilities" icon="checkbox-outline">
            <BulletList items={job.responsibilities} />
          </SectionCard>
        )}

        {/* Benefits */}
        {job.benefits && job.benefits.length > 0 && (
          <SectionCard title="Benefits" icon="gift-outline">
            <BulletList items={job.benefits} variant="check" />
          </SectionCard>
        )}

        {/* Company info card */}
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
      </Animated.ScrollView>

      {/* Sticky apply bar */}
      <View
        className="rounded-t-3xl bg-white px-4 pt-4"
        style={[shadows.tab, { paddingBottom: bottomBarPadding }]}
      >
       <View style={{ alignSelf: "center", width: "100%", maxWidth: 480 }}>
        {job.has_applied ? (
          <View className="flex-row items-center justify-center rounded-full bg-success/10 py-3.5">
            <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
            <Text className="ml-2 text-base font-semibold text-success">
              Already Applied
            </Text>
          </View>
        ) : job.apply_route?.kind === "instructions" ? (
          <View className="rounded-2xl bg-primary-light px-4 py-3">
            <Text className="text-xs font-semibold uppercase text-ink-muted">
              How to apply
            </Text>
            {/* Long instructions scroll inside the box so the bar can't
                squeeze the job details off the screen. */}
            <ScrollView style={{ maxHeight: 120 }} nestedScrollEnabled>
              <Text className="mt-1 text-sm text-ink">
                {job.apply_route.instructions || "Follow the employer's application instructions in the job description."}
              </Text>
            </ScrollView>
          </View>
        ) : job.apply_route && job.apply_route.kind !== "in_app" ? (
          <Button
            title={applyButtonTitle(job)}
            size="lg"
            icon={
              <Ionicons
                name={job.apply_route.kind === "email" ? "mail-outline" : "open-outline"}
                size={18}
                color="#fff"
              />
            }
            onPress={() => openOutsideApply(job)}
          />
        ) : (
          <>
            <Button
              title="Apply Now"
              size="lg"
              morph
              onPress={() => {
                jobsApi.recordApplyClick(job.id);
                router.push(`/(candidate)/apply/${job.id}`);
              }}
            />
            <TouchableOpacity
              className="mt-2 flex-row items-center justify-center py-1"
              onPress={() =>
                router.push({
                  pathname: "/(candidate)/cover-letter-ai",
                  params: { jobId: String(job.id), jobTitle: job.title },
                })
              }
            >
              <Ionicons name="sparkles-outline" size={15} color="#0064EC" />
              <Text className="ml-1.5 text-sm font-semibold text-primary">
                Generate cover letter with AI
              </Text>
            </TouchableOpacity>
          </>
        )}
       </View>
      </View>
    </View>
  );
}
