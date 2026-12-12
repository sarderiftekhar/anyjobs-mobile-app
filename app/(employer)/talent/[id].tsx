import { View, Text, ScrollView } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { talentApi } from "../../../src/api/talent";
import { useMessageCandidate } from "../../../src/hooks/useMessageCandidate";
import { useUserSafety } from "../../../src/components/safety/useUserSafety";
import { CandidateNotes } from "../../../src/components/employer/CandidateNotes";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
  SectionCard,
} from "../../../src/components/ui";
import { ScreenHeader, HeaderIconButton } from "../../../src/components/form";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";

export default function TalentDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const candidateId = Number(id);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["talent", "detail", candidateId],
    queryFn: () => talentApi.getById(candidateId),
    enabled: Number.isFinite(candidateId),
  });

  // Opens (or reuses) the conversation; the employer writes the first message
  // in the chat, as on the website.
  const startChat = useMessageCandidate();

  const safety = useUserSafety(
    data?.candidate ? { id: data.candidate.id, name: data.candidate.name } : null,
    { onBlocked: () => router.back() },
  );

  if (isLoading) {
    return <LoadingSpinner fullScreen message="Loading candidate..." />;
  }

  if (isError || !data?.candidate) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        <Header onBack={() => router.back()} title="Candidate" />
        <EmptyState
          icon="person-remove-outline"
          title="Candidate not found"
          description="We couldn't load this profile."
          actionTitle="Retry"
          onAction={() => refetch()}
        />
      </View>
    );
  }

  const c = data.candidate;
  const p = c.profile;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <Header onBack={() => router.back()} title="Candidate" onMenu={safety.openMenu} />
      {safety.element}

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile header */}
        <Card variant="elevated">
          <View className="items-center">
            <LinearGradient
              colors={gradients.cta}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ borderRadius: 999, padding: 3 }}
            >
              <View className="rounded-full bg-white p-1">
                <Avatar name={c.name} uri={c.avatar ?? undefined} size="xl" />
              </View>
            </LinearGradient>
            <Text className="mt-3 text-2xl font-extrabold text-ink" style={{ letterSpacing: -0.3 }}>
              {c.name}
            </Text>
            <Text className="text-sm text-ink-muted">
              {p.professional_title || "Candidate"}
            </Text>
            {p.current_company ? (
              <Text className="text-xs text-ink-muted">
                at {p.current_company}
              </Text>
            ) : null}

            <View className="mt-2 flex-row flex-wrap justify-center gap-2">
              {p.city ? (
                <View className="flex-row items-center rounded-full bg-primary/10 px-2.5 py-1">
                  <Ionicons name="location" size={13} color={colors.primary.DEFAULT} />
                  <Text className="ml-1 text-xs font-semibold text-primary">
                    {p.city}
                    {p.country ? `, ${p.country}` : ""}
                  </Text>
                </View>
              ) : null}
              {p.years_experience ? (
                <View className="flex-row items-center rounded-full bg-violet-light px-2.5 py-1">
                  <Ionicons name="briefcase" size={13} color={colors.violet.DEFAULT} />
                  <Text className="ml-1 text-xs font-semibold text-violet">
                    {p.years_experience} yrs
                  </Text>
                </View>
              ) : null}
              {p.open_to_work ? (
                <Badge text="Open to work" variant="success" />
              ) : null}
            </View>
          </View>

          <View className="mt-4 flex-row gap-2">
            <Button
              title="Message"
              className="flex-1"
              loading={startChat.isPending}
              icon={<Ionicons name="chatbubble-outline" size={16} color="#fff" />}
              onPress={() => startChat.mutate(candidateId)}
            />
          </View>
        </Card>

        <CandidateNotes candidateId={c.id} />

        {/* Summary */}
        {p.professional_summary ? (
          <Section title="Summary">
            <Text className="text-sm leading-5 text-ink">
              {p.professional_summary}
            </Text>
          </Section>
        ) : null}

        {/* Skills */}
        {c.skills?.length > 0 && (
          <Section title="Skills">
            <View className="flex-row flex-wrap gap-2">
              {c.skills.map((s, i) => (
                <Badge
                  key={`${s.name}-${i}`}
                  text={s.name}
                  variant="primary"
                />
              ))}
            </View>
          </Section>
        )}

        {/* Experience */}
        {c.experience?.length > 0 && (
          <Section title="Experience">
            {c.experience.map((e, i) => (
              <View
                key={i}
                className={`${i > 0 ? "mt-3 border-t border-border pt-3" : ""}`}
              >
                <Text className="text-sm font-semibold text-ink">
                  {e.job_title}
                </Text>
                <Text className="text-xs text-ink-muted">
                  {e.company_name}
                </Text>
                <Text className="mt-0.5 text-[11px] text-ink-muted">
                  {formatDate(e.start_date)} –{" "}
                  {e.is_current ? "Present" : formatDate(e.end_date)}
                </Text>
                {e.description ? (
                  <Text
                    className="mt-1 text-xs text-ink-muted"
                    numberOfLines={4}
                  >
                    {e.description}
                  </Text>
                ) : null}
              </View>
            ))}
          </Section>
        )}

        {/* Education */}
        {c.education?.length > 0 && (
          <Section title="Education">
            {c.education.map((e, i) => (
              <View
                key={i}
                className={`${i > 0 ? "mt-3 border-t border-border pt-3" : ""}`}
              >
                <Text className="text-sm font-semibold text-ink">
                  {e.degree ?? "Degree"}
                  {e.field_of_study ? ` · ${e.field_of_study}` : ""}
                </Text>
                <Text className="text-xs text-ink-muted">
                  {e.institution}
                </Text>
                <Text className="mt-0.5 text-[11px] text-ink-muted">
                  {formatDate(e.start_date)} – {formatDate(e.end_date)}
                  {e.grade ? ` · ${e.grade}` : ""}
                </Text>
              </View>
            ))}
          </Section>
        )}

        {/* Certifications */}
        {c.certifications?.length > 0 && (
          <Section title="Certifications">
            {c.certifications.map((cert, i) => (
              <View
                key={i}
                className={`${i > 0 ? "mt-2 border-t border-border pt-2" : ""}`}
              >
                <Text className="text-sm font-semibold text-ink">
                  {cert.name}
                </Text>
                {cert.issuing_organization ? (
                  <Text className="text-xs text-ink-muted">
                    {cert.issuing_organization}
                  </Text>
                ) : null}
              </View>
            ))}
          </Section>
        )}

        {/* Languages */}
        {c.languages?.length > 0 && (
          <Section title="Languages">
            <View className="flex-row flex-wrap gap-2">
              {c.languages.map((l, i) => (
                <Badge
                  key={`${l.language}-${i}`}
                  text={`${l.language}${l.proficiency_level ? ` · ${l.proficiency_level}` : ""}`}
                  variant="gray"
                />
              ))}
            </View>
          </Section>
        )}
      </ScrollView>
    </View>
  );
}

function Header({ onBack, title, onMenu }: { onBack: () => void; title: string; onMenu?: () => void }) {
  return (
    <ScreenHeader
      title={title}
      onBack={onBack}
      right={
        onMenu ? (
          <HeaderIconButton
            icon="ellipsis-vertical"
            onPress={onMenu}
            accessibilityLabel="Report or block this candidate"
          />
        ) : undefined
      }
    />
  );
}

const SECTION_ICONS: Record<string, React.ComponentProps<typeof Ionicons>["name"]> = {
  Summary: "person-outline",
  Skills: "pricetags-outline",
  Experience: "briefcase-outline",
  Education: "school-outline",
  Certifications: "ribbon-outline",
  Languages: "language-outline",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <SectionCard title={title} icon={SECTION_ICONS[title]}>
      {children}
    </SectionCard>
  );
}

function formatDate(d?: string | null) {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.valueOf())) return d;
  return dt.toLocaleDateString(undefined, { month: "short", year: "numeric" });
}
