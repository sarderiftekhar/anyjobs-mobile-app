import { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, KeyboardAvoidingView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card } from "../../../src/components/ui";
import { ScreenHeader } from "../../../src/components/form";
import { StickyFooter } from "../../../src/components/ui/StickyFooter";
import { CategoryBadge } from "../../../src/components/interviewPrep/QuestionBrowser";
import { INTERVIEW_QUESTIONS, MOCK_QUESTION_COUNT } from "../../../src/data/interviewQuestions";
import { KEYBOARD_BEHAVIOR } from "../../../src/lib/keyboard";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";
import type { InterviewQuestion } from "../../../src/types/interviewPrep";

type Phase = "intro" | "active" | "done";

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Mock interview (website MockInterview): random questions, a timer, previous/next, then a summary. */
export default function MockInterviewScreen() {
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<Phase>("intro");
  const [list, setList] = useState<InterviewQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (phase !== "active") return;
    // From the start time, so the clock stays right if the app was in the background.
    const t = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(t);
  }, [phase, startedAt]);

  const start = () => {
    setList(shuffle(INTERVIEW_QUESTIONS).slice(0, MOCK_QUESTION_COUNT));
    setIdx(0);
    setSeconds(0);
    setStartedAt(Date.now());
    setPhase("active");
  };

  const finish = () => {
    setSeconds(Math.floor((Date.now() - startedAt) / 1000));
    setPhase("done");
  };

  const current = list[idx];

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Mock Interview" />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: phase === "active" ? 24 : insets.bottom + 32 }}>
        {phase === "intro" && (
          <Card animated={false} className="items-center py-8">
            <LinearGradient
              colors={gradients.cta}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center" }}
            >
              <Ionicons name="timer-outline" size={30} color="#FFFFFF" />
            </LinearGradient>
            <Text className="mt-4 text-center text-lg font-bold text-ink">Practice in real time</Text>
            <Text className="mt-2 text-center text-sm text-ink-muted">
              Answer {MOCK_QUESTION_COUNT} random interview questions out loud while the timer runs.
            </Text>
            <Button title="Start" size="lg" className="mt-6 self-stretch" onPress={start} />
          </Card>
        )}

        {phase === "active" && current && (
          <>
            <View className="mb-3 flex-row items-center">
              <Text className="flex-1 text-sm font-semibold text-primary">
                Question {idx + 1} of {list.length}
              </Text>
              <View className="flex-row items-center">
                <Ionicons name="time-outline" size={16} color={colors.ink.muted} />
                <Text className="ml-1 text-sm font-semibold text-ink-soft" accessibilityLabel={`Time ${formatTime(seconds)}`}>
                  {formatTime(seconds)}
                </Text>
              </View>
            </View>
            <View className="rounded-3xl border border-violet/20 bg-violet-light p-5">
              <View className="mb-3 flex-row flex-wrap">
                <CategoryBadge category={current.category} />
              </View>
              <Text className="text-lg leading-7 text-ink">{current.text}</Text>
            </View>
          </>
        )}

        {phase === "done" && (
          <>
            <Card animated={false} className="mb-4 items-center py-6">
              <Ionicons name="checkmark-circle" size={40} color={colors.success} />
              <Text className="mt-3 text-center text-lg font-bold text-ink">Mock interview finished</Text>
              <Text className="mt-1 text-center text-sm text-ink-muted">
                {list.length} questions in {formatTime(seconds)}
              </Text>
            </Card>
            <Text className="mb-2 text-base font-extrabold text-ink">Questions you practised</Text>
            <Text className="mb-3 text-sm text-ink-muted">Tap one to write your answer and see a sample answer.</Text>
            {list.map((q, i) => (
              <TouchableOpacity
                key={q.id}
                onPress={() => router.push({ pathname: "/(candidate)/interview-prep/question", params: { id: q.id } })}
                activeOpacity={0.7}
                accessibilityRole="button"
                className="mb-2 flex-row items-start rounded-2xl border border-border bg-surface p-4"
              >
                <Text className="mr-2 text-sm font-semibold text-primary">{i + 1}.</Text>
                <Text className="flex-1 text-sm text-ink">{q.text}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.ink.muted} style={{ marginLeft: 8 }} />
              </TouchableOpacity>
            ))}
            <Button title="Start a new mock interview" className="mt-4" onPress={start} />
          </>
        )}
      </ScrollView>

      {phase === "active" && (
        <StickyFooter>
          <View className="flex-row gap-2">
            <Button
              title="Previous"
              variant="outline"
              size="sm"
              className="flex-1"
              disabled={idx === 0}
              onPress={() => setIdx((i) => Math.max(i - 1, 0))}
            />
            <Button
              title="Next"
              variant="outline"
              size="sm"
              className="flex-1"
              disabled={idx === list.length - 1}
              onPress={() => setIdx((i) => Math.min(i + 1, list.length - 1))}
            />
            <Button title="Finish" variant="danger" size="sm" className="flex-1" onPress={finish} />
          </View>
        </StickyFooter>
      )}
    </KeyboardAvoidingView>
  );
}
