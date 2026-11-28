import { useMemo, useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Input } from "../ui";
import { ChipSelect } from "../form";
import { QUESTION_CATEGORIES, categoryLabel } from "../../data/interviewQuestions";
import type { InterviewQuestion, QuestionCategory } from "../../types/interviewPrep";
import { colors } from "../../theme/colors";

const CATEGORY_BADGE: Record<QuestionCategory, "success" | "primary" | "warning" | "danger"> = {
  behavioral: "success",
  role: "primary",
  company: "warning",
  salary: "danger",
};

export function CategoryBadge({ category }: { category: QuestionCategory }) {
  return <Badge text={categoryLabel(category)} variant={CATEGORY_BADGE[category]} />;
}

const FILTER_OPTIONS = [
  { value: "all", label: "All" },
  ...QUESTION_CATEGORIES.map((c) => ({ value: c.key, label: c.label })),
];

/**
 * Search box, category chips and the question list (website QuestionList).
 * Used for the built-in bank and for AI practice sets. Render it inside a
 * ScrollView with keyboardShouldPersistTaps="handled".
 */
export function QuestionBrowser({
  questions,
  onOpen,
}: {
  questions: InterviewQuestion[];
  onOpen: (q: InterviewQuestion) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<QuestionCategory | "all">("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return questions.filter(
      (item) =>
        (category === "all" || item.category === category) &&
        (q.length === 0 || item.text.toLowerCase().includes(q)),
    );
  }, [questions, query, category]);

  return (
    <View>
      <Input
        icon="search-outline"
        value={query}
        onChangeText={setQuery}
        placeholder="Search questions"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search questions"
      />
      <ChipSelect
        options={FILTER_OPTIONS}
        value={[category]}
        multiple={false}
        // Tapping the active chip again clears it: fall back to "All".
        onChange={(next) => setCategory((next[0] as QuestionCategory | "all" | undefined) ?? "all")}
      />

      <Text className="mb-2 mt-2 text-xs font-medium text-ink-muted">
        {filtered.length} {filtered.length === 1 ? "question" : "questions"}
      </Text>

      {filtered.length === 0 ? (
        <Text className="py-6 text-center text-sm text-ink-muted">No questions match your search.</Text>
      ) : (
        filtered.map((q) => (
          <TouchableOpacity
            key={q.id}
            onPress={() => onOpen(q)}
            activeOpacity={0.7}
            accessibilityRole="button"
            className="mb-3 rounded-2xl border border-border bg-surface p-4"
          >
            <View className="flex-row items-start">
              <Text className="flex-1 text-sm font-medium text-ink">{q.text}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.ink.muted} style={{ marginLeft: 8, marginTop: 1 }} />
            </View>
            <View className="mt-2 flex-row flex-wrap">
              <CategoryBadge category={q.category} />
            </View>
          </TouchableOpacity>
        ))
      )}
    </View>
  );
}
