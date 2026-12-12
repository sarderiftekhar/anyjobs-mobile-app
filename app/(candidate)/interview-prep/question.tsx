import { useCallback, useState } from "react";
import { View, Text, ScrollView, KeyboardAvoidingView } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, EmptyState, Input, LoadingSpinner } from "../../../src/components/ui";
import { ScreenHeader } from "../../../src/components/form";
import { CategoryBadge } from "../../../src/components/interviewPrep/QuestionBrowser";
import { MAX_ANSWER_CHARS, useDraft } from "../../../src/components/interviewPrep/prepStorage";
import { useAiPracticeStore } from "../../../src/components/interviewPrep/aiPracticeStore";
import { ReportAiContent } from "../../../src/components/ai/ReportAiContent";
import { INTERVIEW_QUESTIONS, sampleAnswerFor, scoreAnswer } from "../../../src/data/interviewQuestions";
import { KEYBOARD_BEHAVIOR } from "../../../src/lib/keyboard";
import { colors } from "../../../src/theme/colors";
import type { InterviewQuestion } from "../../../src/types/interviewPrep";

/**
 * One question: write an answer (autosaved on the device), the local score,
 * and the sample answer. Opens built-in questions by id, or AI practice
 * questions (source=ai) from the set loaded on the AI screen.
 */
export default function QuestionScreen() {
  const insets = useSafeAreaInsets();
  const { id, source } = useLocalSearchParams<{ id: string; source?: string }>();
  const aiQuestions = useAiPracticeStore((s) => s.questions);
  const isAi = source === "ai";
  const question = (isAi ? aiQuestions : INTERVIEW_QUESTIONS).find((q) => q.id === id);

  if (!question) {
    return (
      <View className="flex-1 bg-background">
        <View style={{ paddingTop: insets.top }}>
          <ScreenHeader title="Question" />
        </View>
        <EmptyState
          icon="help-circle-outline"
          title="Question not found"
          description={isAi ? "Load the AI questions for your industry again." : "Go back and pick a question."}
        />
      </View>
    );
  }

  return <QuestionDetail key={question.id} question={question} isAi={isAi} />;
}

function QuestionDetail({ question, isAi }: { question: InterviewQuestion; isAi: boolean }) {
  const insets = useSafeAreaInsets();
  const score = useCallback((answer: string) => scoreAnswer(answer, question.category), [question.category]);
  const draft = useDraft(question.id, score);
  const [showSample, setShowSample] = useState(false);
  const sample = question.sampleAnswer || sampleAnswerFor(question.id);

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title={isAi ? "AI Practice Question" : "Practice Question"} />
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}
        keyboardShouldPersistTaps="handled"
      >
        <Card animated={false} className="mb-4">
          <View className="mb-2 flex-row flex-wrap gap-2">
            <CategoryBadge category={question.category} />
            {isAi && <Badge text="AI" variant="info" />}
          </View>
          <Text className="text-lg font-bold text-ink">{question.text}</Text>
        </Card>

        {!draft.loaded ? (
          <LoadingSpinner message="Loading your answer..." />
        ) : (
          <>
            <Input
              label="Your answer"
              value={draft.answer}
              onChangeText={draft.setAnswer}
              multiline
              maxLength={MAX_ANSWER_CHARS}
              autoCapitalize="sentences"
              placeholder="Write your answer here..."
              style={{ minHeight: 200, textAlignVertical: "top" }}
              accessibilityLabel="Your answer"
            />
            <View className="-mt-2 mb-1 flex-row flex-wrap items-center gap-2">
              <Text
                className={`flex-1 text-xs ${
                  draft.status === "saved" ? "font-medium text-primary" : draft.status === "error" ? "text-danger" : "text-ink-muted"
                }`}
              >
                {draft.status === "saved"
                  ? "Saved on this device"
                  : draft.status === "error"
                    ? "Couldn't save on this device"
                    : "Autosaves on this device as you type"}
              </Text>
              {draft.score !== undefined && draft.answer.trim() !== "" && (
                <View className="rounded-full border border-primary/30 bg-primary-light px-3 py-1">
                  <Text className="text-xs font-semibold text-primary">Score: {draft.score}</Text>
                </View>
              )}
            </View>
            <Text className="mb-4 text-xs text-ink-muted">
              The score is a rough guide. It rewards a STAR structure (Situation, Task, Action, Result), numbers,
              results, teamwork and what you learned.
            </Text>
          </>
        )}

        <Button
          title={showSample ? "Hide sample answer" : "Sample answer"}
          variant="outline"
          onPress={() => setShowSample((v) => !v)}
          icon={<Ionicons name={showSample ? "eye-off-outline" : "bulb-outline"} size={18} color={colors.primary.DEFAULT} />}
        />

        {showSample && (
          <Card animated={false} className="mt-4">
            <Text className="mb-2 text-base font-extrabold text-ink">Sample answer</Text>
            <View className="rounded-2xl border border-violet/20 bg-violet-light p-4">
              <Text className="text-sm leading-6 text-ink" selectable>
                {sample}
              </Text>
            </View>
            <View className="mt-3 flex-row flex-wrap">
              <Badge text="High-scoring example" variant="primary" />
            </View>
            {isAi && (
              <>
                <View className="mt-3 flex-row items-start">
                  <Ionicons name="information-circle-outline" size={14} color={colors.ink.muted} style={{ marginTop: 1 }} />
                  <Text className="ml-1.5 flex-1 text-xs text-ink-muted">
                    AI-generated. AI can make mistakes — please check it.
                  </Text>
                </View>
                <ReportAiContent feature="interview_practice" content={`${question.text}\n\n${sample}`} className="mt-1" />
              </>
            )}
          </Card>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
