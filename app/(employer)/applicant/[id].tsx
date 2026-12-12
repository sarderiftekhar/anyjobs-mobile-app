import { View, Text, ScrollView, TouchableOpacity, Alert } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useApplicantDetail, useUpdateApplicantStatus, useRateApplicant } from "../../../src/hooks/useEmployer";
import { CandidateNotes } from "../../../src/components/employer/CandidateNotes";
import { openExternalUrl } from "../../../src/lib/openExternal";
import { employerApi } from "../../../src/api/employer";
import { useMessageCandidate } from "../../../src/hooks/useMessageCandidate";
import { Avatar, Badge, Button, EmptyState, LoadingSpinner, GradientHero, SectionCard } from "../../../src/components/ui";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";

export default function ApplicantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const applicantId = id ? parseInt(id, 10) : NaN;

  const { data: applicant, isLoading } = useApplicantDetail(applicantId);
  const updateStatus = useUpdateApplicantStatus();
  const rate = useRateApplicant();

  const startChat = useMessageCandidate();
  useLightStatusBar();

  const handleAction = (status: string, label: string) => {
    Alert.alert(`${label} Applicant`, `Mark this applicant as ${label.toLowerCase()}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: label,
        onPress: () => updateStatus.mutate({ id: applicantId, status }),
      },
    ]);
  };

  // Bad/missing id (e.g. malformed deep link) would otherwise disable the
  // query and leave the screen on a spinner forever.
  if (!Number.isFinite(applicantId)) {
    return (
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <EmptyState
          icon="alert-circle-outline"
          title="Applicant not found"
          description="This link is invalid or has expired."
          actionTitle="Go back"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  if (isLoading || !applicant) {
    return (
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <LoadingSpinner fullScreen />
      </View>
    );
  }

  const statusColor =
    applicant.status === "shortlisted"
      ? colors.success
      : applicant.status === "rejected"
        ? colors.danger
        : colors.violet.soft;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        {/* Gradient hero: header, profile, match score, status, rating */}
        <GradientHero style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 24 }}>
          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={() => router.back()}
              className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <Text className="ml-3 text-lg font-bold text-white">Applicant Details</Text>
          </View>

          {/* Profile header */}
          <View className="items-center pt-6">
            <View className="rounded-full border-2 border-white/40 p-1">
              <Avatar name={applicant.candidate.name} uri={applicant.candidate.avatar_url} size="xl" />
            </View>
            <Text className="mt-3 text-2xl font-extrabold text-white" style={{ letterSpacing: -0.3 }}>
              {applicant.candidate.name}
            </Text>
            <Text className="text-sm text-white/75">{applicant.candidate.title ?? "Candidate"}</Text>
            {applicant.candidate.location && (
              <View className="mt-2 flex-row items-center rounded-full border border-white/15 bg-black/20 px-3 py-1">
                <Ionicons name="location" size={13} color="#FFFFFF" />
                <Text className="ml-1 text-xs font-semibold text-white">{applicant.candidate.location}</Text>
              </View>
            )}
          </View>

          {/* Match & status */}
          <View className="mt-5 flex-row gap-3">
            <View className="flex-1 items-center rounded-2xl border border-white/15 bg-black/20 py-3">
              <Text className="text-3xl font-extrabold text-white">{applicant.match_score}%</Text>
              <Text className="text-xs font-medium text-white/70">Match Score</Text>
            </View>
            <View className="flex-1 items-center justify-center rounded-2xl border border-white/15 bg-black/20 py-3">
              <View className="flex-row items-center">
                <View className="mr-1.5 h-2 w-2 rounded-full" style={{ backgroundColor: statusColor }} />
                <Text className="text-base font-bold capitalize text-white">{applicant.status}</Text>
              </View>
              <Text className="mt-1 text-xs font-medium text-white/70">Current Status</Text>
            </View>
          </View>

          {/* Rating (same 1–5 rating as the website's applicant page) */}
          <View className="mt-4 flex-row items-center justify-center">
            {[1, 2, 3, 4, 5].map((star) => {
              const value = rate.isPending ? rate.variables?.rating ?? applicant.rating ?? 0 : applicant.rating ?? 0;
              return (
                <TouchableOpacity
                  key={star}
                  onPress={() =>
                    rate.mutate(
                      { id: applicantId, rating: star },
                      { onError: () => Alert.alert("Couldn't save rating", "Please try again.") },
                    )
                  }
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  className="px-1"
                  accessibilityLabel={`Rate ${star} out of 5`}
                >
                  <Ionicons
                    name={star <= value ? "star" : "star-outline"}
                    size={28}
                    color={star <= value ? colors.warning : "rgba(255,255,255,0.5)"}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </GradientHero>

        <View className="px-4">
        {/* Applied for */}
        <SectionCard title="Applied For" icon="briefcase-outline">
          <Text className="text-base font-semibold text-ink">{applicant.job_title}</Text>
          <Text className="mt-0.5 text-xs text-ink-muted">
            Applied {new Date(applicant.applied_at).toLocaleDateString()}
          </Text>
        </SectionCard>

        {/* Skills */}
        {applicant.candidate.skills.length > 0 && (
          <SectionCard title="Skills" icon="pricetags-outline">
            <View className="flex-row flex-wrap gap-1.5">
              {applicant.candidate.skills.map((skill) => (
                <Badge key={skill} text={skill} variant="primary" size="md" />
              ))}
            </View>
          </SectionCard>
        )}

        {/* Cover letter */}
        {applicant.cover_letter && (
          <SectionCard title="Cover Letter" icon="document-text-outline">
            <Text className="text-sm leading-6 text-ink-soft">{applicant.cover_letter}</Text>
          </SectionCard>
        )}

        {/* CV link */}
        {applicant.cv_url && (
          <TouchableOpacity
            className="mt-4"
            activeOpacity={0.85}
            onPress={async () => {
              // cv_url needs the login token, which a browser can't send, so
              // open a short-lived signed link instead.
              try {
                openExternalUrl(await employerApi.applicantCvLink(applicantId));
              } catch (e: any) {
                Alert.alert("Couldn't open CV", e?.response?.data?.message ?? "Please try again.");
              }
            }}
            accessibilityRole="link"
          >
            <LinearGradient
              colors={gradients.ctaSoft}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 20, borderWidth: 1, borderColor: "rgba(124,58,237,0.15)" }}
            >
              <LinearGradient
                colors={gradients.cta}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" }}
              >
                <Ionicons name="document-text" size={20} color="#FFFFFF" />
              </LinearGradient>
              <Text className="ml-3 flex-1 text-sm font-bold text-ink">View Resume / CV</Text>
              <Ionicons name="open-outline" size={18} color={colors.violet.DEFAULT} />
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Contact */}
        <SectionCard title="Contact" icon="mail-outline">
          <View className="flex-row items-center">
            <Ionicons name="mail" size={16} color={colors.primary.DEFAULT} />
            <Text className="ml-2 flex-1 text-sm text-ink-soft" numberOfLines={1}>{applicant.candidate.email}</Text>
          </View>
        </SectionCard>

        {applicant.candidate.id ? <CandidateNotes candidateId={applicant.candidate.id} /> : null}
        </View>
      </ScrollView>

      {/* Bottom actions */}
      <View className="flex-row items-center gap-2 rounded-t-3xl bg-white px-4 pt-4" style={[shadows.tab, { paddingBottom: insets.bottom + 10 }]}>
        {applicant.status === "applied" && (
          <>
            <Button title="Shortlist" className="flex-1" onPress={() => handleAction("shortlisted", "Shortlist")} />
            <Button title="Reject" variant="danger" className="flex-1" onPress={() => handleAction("rejected", "Reject")} />
          </>
        )}
        {applicant.status === "shortlisted" && (
          <>
            <Button title="Schedule Interview" className="flex-1" onPress={() => handleAction("interviewed", "Interview")} />
            <Button title="Reject" variant="outline" className="flex-1" onPress={() => handleAction("rejected", "Reject")} />
          </>
        )}
        <TouchableOpacity
          className="h-11 w-11 items-center justify-center rounded-full bg-violet-light"
          onPress={() => startChat.mutate(applicant.candidate.id)}
          disabled={startChat.isPending}
          accessibilityRole="button"
          accessibilityLabel="Message candidate"
        >
          <Ionicons name="chatbubble-ellipses" size={20} color={colors.violet.DEFAULT} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
