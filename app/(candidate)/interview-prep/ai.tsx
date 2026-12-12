import { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, KeyboardAvoidingView, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, EmptyState, LoadingSpinner, Select } from "../../../src/components/ui";
import { ScreenHeader } from "../../../src/components/form";
import { AiConsentGuard } from "../../../src/components/ai/AiConsentGuard";
import { QuestionBrowser } from "../../../src/components/interviewPrep/QuestionBrowser";
import { useAiPracticeStore } from "../../../src/components/interviewPrep/aiPracticeStore";
import { useInterviewPrepIndustries, usePracticeQuestions } from "../../../src/hooks/useCareer";
import { isUpgradeRequired, planLimitMessage } from "../../../src/lib/apiErrors";
import { KEYBOARD_BEHAVIOR } from "../../../src/lib/keyboard";
import { colors } from "../../../src/theme/colors";
import { LinearGradient } from "expo-linear-gradient";
import { gradients } from "../../../src/theme/colors";

/** Only this part of Interview Prep uses AI, so only it sits behind the consent guard. */
export default function AiPracticeScreenGuarded() {
  return (
    <AiConsentGuard>
      <AiPracticeScreen />
    </AiConsentGuard>
  );
}

/**
 * Steps shown while the AI writes a new set (website QuestionList). The
 * server answers in one request, so progress is estimated from elapsed time:
 * it stops at 95% and jumps to 100% when the questions arrive.
 */
const GENERATION_STEPS = [
  { label: "Behavioural questions", until: 8 },
  { label: "Role and technical questions", until: 20 },
  { label: "Situational questions", until: 28 },
  { label: "Salary and offer questions", until: 34 },
];
const ESTIMATED_SECONDS = 36;

/** A 403 plan gate: mobile sends upgrade_required; the web controller sends locked. */
function isPlanLocked(err: any) {
  return isUpgradeRequired(err) || (err?.response?.status === 403 && !!err?.response?.data?.locked);
}

function errorMessage(err: any): string {
  if (isPlanLocked(err)) return planLimitMessage(err);
  if (err?.code === "ECONNABORTED") return "This is taking longer than expected. Please try again in a minute.";
  return err?.response?.data?.message ?? "We could not load the questions. Please try again.";
}

function AiPracticeScreen() {
  const insets = useSafeAreaInsets();
  const industries = useInterviewPrepIndustries();
  const generate = usePracticeQuestions();
  const { industryName, questions, setFromResponse, clear } = useAiPracticeStore();

  const [industry, setIndustry] = useState("");
  const [error, setError] = useState<{ text: string; locked: boolean } | null>(null);
  const [progress, setProgress] = useState<{ industry: string; startedAt: number; finished: boolean } | null>(null);
  const [elapsed, setElapsed] = useState(0);

  const options = useMemo(
    () => (industries.data ?? []).map((i) => ({ value: String(i.value), label: i.label })),
    [industries.data],
  );

  useEffect(() => {
    if (!progress || progress.finished) return;
    setElapsed(0);
    const timer = setInterval(() => setElapsed((Date.now() - progress.startedAt) / 1000), 250);
    return () => clearInterval(timer);
  }, [progress?.startedAt, progress?.finished]);

  const load = async () => {
    const picked = industries.data?.find((i) => String(i.value) === industry);
    if (!picked || generate.isPending) return;
    setError(null);
    setProgress({ industry: picked.label, startedAt: Date.now(), finished: false });
    try {
      const set = await generate.mutateAsync(picked.value);
      setProgress((p) => (p ? { ...p, finished: true } : p));
      await new Promise((r) => setTimeout(r, 600)); // let the bar reach 100%
      const count = setFromResponse(set, picked.label, picked.value);
      if (count === 0) setError({ text: "We could not load the questions. Please try again.", locked: false });
    } catch (e: any) {
      setError({ text: errorMessage(e), locked: isPlanLocked(e) });
    } finally {
      setProgress(null);
    }
  };

  const percent = progress?.finished ? 100 : Math.min(95, Math.round((elapsed / ESTIMATED_SECONDS) * 100));
  const currentStep = GENERATION_STEPS.findIndex((s) => elapsed < s.until);

  const header = (
    <View style={{ paddingTop: insets.top }}>
      <ScreenHeader title="AI Practice Questions" />
    </View>
  );

  if (industries.isLoading) {
    return (
      <View className="flex-1 bg-background">
        {header}
        <LoadingSpinner fullScreen message="Loading industries..." />
      </View>
    );
  }

  if (industries.isError) {
    const locked = isPlanLocked(industries.error);
    return (
      <View className="flex-1 bg-background">
        {header}
        {locked ? (
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}>
            <PlanLimitCard text={planLimitMessage(industries.error)} />
          </ScrollView>
        ) : (
          <EmptyState
            icon="cloud-offline-outline"
            title="Couldn't load industries"
            description="Please check your connection and try again."
            actionTitle="Try again"
            onAction={() => industries.refetch()}
          />
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} className="flex-1 bg-background">
      {header}
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {progress ? (
          <Card animated={false} accessibilityLiveRegion="polite">
            <View className="flex-row items-center">
              <Ionicons name="sparkles" size={20} color={colors.primary.DEFAULT} />
              <Text className="ml-2 flex-1 text-base font-extrabold text-ink">Writing your practice questions</Text>
            </View>
            <Text className="mt-2 text-sm text-ink-soft">
              AI is writing 20–30 questions with sample answers for {progress.industry}.
            </Text>
            <View
              className="mt-4 h-2 w-full overflow-hidden rounded-full bg-border"
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: percent }}
            >
              <LinearGradient
                colors={gradients.cta}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ height: "100%", borderRadius: 999, width: `${percent}%` }}
              />
            </View>
            <Text className="mt-1.5 text-right text-xs text-ink-muted">{percent}%</Text>
            <View className="mt-2 gap-2">
              {GENERATION_STEPS.map((step, i) => {
                const finished = progress.finished;
                const done = finished || (currentStep === -1 ? true : i < currentStep);
                const active =
                  !finished && (currentStep === -1 ? i === GENERATION_STEPS.length - 1 : i === currentStep);
                return (
                  <View key={step.label} className="flex-row items-center">
                    {active ? (
                      <ActivityIndicator size="small" color={colors.primary.DEFAULT} style={{ width: 18 }} />
                    ) : done ? (
                      <Ionicons name="checkmark-circle" size={18} color={colors.primary.DEFAULT} />
                    ) : (
                      <View className="h-[18px] w-[18px] rounded-full border border-border" />
                    )}
                    <Text
                      className={`ml-2 flex-1 text-sm ${
                        active ? "font-medium text-ink" : done ? "text-ink-soft" : "text-ink-muted"
                      }`}
                    >
                      {step.label}
                    </Text>
                  </View>
                );
              })}
            </View>
            <Text className="mt-4 text-xs text-ink-muted">
              {progress.finished
                ? "Done. Opening your questions…"
                : "This takes up to a minute. Please keep this screen open."}
            </Text>
          </Card>
        ) : questions.length > 0 ? (
          <>
            <View className="mb-2 flex-row flex-wrap items-center justify-between gap-2">
              <Text className="flex-1 text-sm text-ink-soft">
                Showing {questions.length} questions for <Text className="font-semibold text-ink">{industryName}</Text>
              </Text>
              <TouchableOpacity onPress={clear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityRole="button">
                <Text className="text-sm font-semibold text-primary">Choose another industry</Text>
              </TouchableOpacity>
            </View>
            <View className="mb-4 flex-row items-start">
              <Ionicons name="information-circle-outline" size={14} color={colors.ink.muted} style={{ marginTop: 1 }} />
              <Text className="ml-1.5 flex-1 text-xs text-ink-muted">
                AI-generated. AI can make mistakes — please check it.
              </Text>
            </View>
            <QuestionBrowser
              questions={questions}
              onOpen={(q) =>
                router.push({ pathname: "/(candidate)/interview-prep/question", params: { id: q.id, source: "ai" } })
              }
            />
          </>
        ) : error?.locked ? (
          <PlanLimitCard text={error.text} />
        ) : (
          <Card animated={false}>
            <View className="mb-3 flex-row items-center">
              <Ionicons name="sparkles-outline" size={18} color={colors.primary.DEFAULT} />
              <Text className="ml-2 flex-1 text-base font-extrabold text-ink">AI questions for your industry</Text>
            </View>
            <Select
              label="Industry"
              placeholder="Select your industry"
              value={industry}
              options={options}
              onChange={(v) => {
                setIndustry(v);
                setError(null);
              }}
              searchable
              icon="business-outline"
            />
            <Button
              title={generate.isPending ? "Writing questions…" : "Get questions"}
              disabled={!industry || options.length === 0}
              loading={generate.isPending}
              onPress={load}
            />
            <Text className="mt-3 text-xs text-ink-muted">
              AI writes 20–30 questions with sample answers. This can take up to a minute.
            </Text>
            {options.length === 0 && (
              <Text className="mt-2 text-xs text-ink-muted">No industries are available right now.</Text>
            )}
            {error && (
              <View className="mt-3 rounded-xl border border-danger/30 bg-danger/10 p-3">
                <Text className="text-sm text-danger">{error.text}</Text>
              </View>
            )}
          </Card>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Neutral plan-limit notice: no plan names, prices or upgrade links (App Store rules). */
function PlanLimitCard({ text }: { text: string }) {
  return (
    <Card animated={false}>
      <View className="flex-row items-start">
        <Ionicons name="lock-closed-outline" size={20} color={colors.ink.muted} style={{ marginTop: 1 }} />
        <View className="ml-3 flex-1">
          <Text className="text-base font-semibold text-ink">Not available on your current plan</Text>
          <Text className="mt-1 text-sm text-ink-muted">{text}</Text>
        </View>
      </View>
      <Text className="mt-3 text-sm text-ink-soft">
        The practice questions, mock interview and checklist are still available on the Interview Prep screen.
      </Text>
    </Card>
  );
}
