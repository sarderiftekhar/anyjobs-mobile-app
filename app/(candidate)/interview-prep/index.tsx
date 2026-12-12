import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { router, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "../../../src/components/form";
import { StepChecklist } from "../../../src/components/interviewPrep/StepChecklist";
import { INTERVIEW_QUESTIONS, MOCK_QUESTION_COUNT } from "../../../src/data/interviewQuestions";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";

/** Interview Prep hub: checklist, then links to questions, mock interview and AI questions. */
export default function InterviewPrepScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Interview Prep" />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}>
        <Text className="mb-4 text-sm text-ink-soft">
          Prepare for your upcoming interviews with practice questions and mock interviews.
        </Text>

        <Text className="mb-2 text-base font-extrabold text-ink">Checklist</Text>
        <StepChecklist />

        <Text className="mb-2 mt-6 text-base font-extrabold text-ink">Practice</Text>
        <HubLink
          icon="help-circle-outline"
          title="Practice questions"
          subtitle={`${INTERVIEW_QUESTIONS.length} common questions. Write your answers and see sample answers.`}
          href="/(candidate)/interview-prep/questions"
        />
        <HubLink
          icon="timer-outline"
          title="Mock interview"
          subtitle={`${MOCK_QUESTION_COUNT} random questions with a timer.`}
          href="/(candidate)/interview-prep/mock"
        />
        <HubLink
          icon="sparkles-outline"
          title="AI questions for your industry"
          subtitle="20–30 questions with sample answers, written by AI for your industry."
          href="/(candidate)/interview-prep/ai"
        />
      </ScrollView>
    </View>
  );
}

function HubLink({
  icon,
  title,
  subtitle,
  href,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  href: Href;
}) {
  return (
    <TouchableOpacity
      onPress={() => router.push(href)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={title}
      className="mb-3 flex-row items-center rounded-3xl border border-border bg-surface p-4"
      style={shadows.card}
    >
      <LinearGradient
        colors={gradients.cta}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" }}
      >
        <Ionicons name={icon} size={22} color="#FFFFFF" />
      </LinearGradient>
      <View className="ml-3 flex-1">
        <Text className="text-base font-bold text-ink">{title}</Text>
        <Text className="mt-0.5 text-sm text-ink-muted">{subtitle}</Text>
      </View>
      <View className="ml-2 h-8 w-8 items-center justify-center rounded-full bg-violet-light">
        <Ionicons name="chevron-forward" size={16} color={colors.violet.DEFAULT} />
      </View>
    </TouchableOpacity>
  );
}
