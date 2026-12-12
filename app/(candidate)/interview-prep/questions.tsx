import { View, Text, ScrollView, TouchableOpacity, KeyboardAvoidingView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "../../../src/components/form";
import { QuestionBrowser } from "../../../src/components/interviewPrep/QuestionBrowser";
import { INTERVIEW_QUESTIONS } from "../../../src/data/interviewQuestions";
import { KEYBOARD_BEHAVIOR } from "../../../src/lib/keyboard";

/** Built-in question bank (website QuestionList). */
export default function PracticeQuestionsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Practice Questions" />
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
          <Text className="flex-1 text-sm text-ink-soft">Tap a question to write your answer.</Text>
          <TouchableOpacity
            onPress={() => router.navigate("/(candidate)/(tabs)/my-jobs?view=interviews")}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="link"
          >
            <Text className="text-sm font-semibold text-primary">Upcoming interviews</Text>
          </TouchableOpacity>
        </View>
        <QuestionBrowser
          questions={INTERVIEW_QUESTIONS}
          onOpen={(q) =>
            router.push({ pathname: "/(candidate)/interview-prep/question", params: { id: q.id } })
          }
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
