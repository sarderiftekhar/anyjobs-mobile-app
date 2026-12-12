import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card } from "../ui";
import { CHECKLIST_STEPS } from "../../data/interviewQuestions";
import { useChecklistState } from "./prepStorage";
import { LinearGradient } from "expo-linear-gradient";
import { gradients } from "../../theme/colors";

/**
 * One checklist step at a time with progress, like the website's
 * StepChecklist. Done steps and the current step are saved on the device.
 */
export function StepChecklist() {
  const { state, update, loaded } = useChecklistState();

  const total = CHECKLIST_STEPS.length;
  const index = Math.min(Math.max(state.step, 0), total - 1);
  const current = CHECKLIST_STEPS[index];
  const doneSet = new Set(state.done.filter((id) => CHECKLIST_STEPS.some((s) => s.id === id)));
  const completed = doneSet.size;
  const percent = Math.round((completed / total) * 100);
  const isDone = doneSet.has(current.id);

  const mark = (value: boolean) => {
    const next = new Set(doneSet);
    if (value) next.add(current.id);
    else next.delete(current.id);
    update({ done: Array.from(next), step: index });
  };

  const go = (dir: -1 | 1) => {
    update({ done: Array.from(doneSet), step: Math.min(Math.max(index + dir, 0), total - 1) });
  };

  return (
    <Card animated={false} variant="elevated">
      <View className="flex-row items-start">
        <View className="flex-1 pr-3">
          <Text className="text-xs font-bold uppercase tracking-wider text-violet">
            Step {index + 1} of {total}
          </Text>
          <Text className="mt-1 text-base font-bold text-primary">{current.section}</Text>
        </View>
        <View className="flex-row items-center">
          <Text className="mr-2 text-xs text-ink-muted">{percent}%</Text>
          <View className="rounded-full bg-primary/10 px-3 py-1">
            <Text className="text-xs font-semibold text-primary">
              {completed}/{total}
            </Text>
          </View>
        </View>
      </View>

      <View
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-border"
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

      <View className="mt-4 flex-row items-start rounded-2xl border border-violet/20 bg-violet-light p-4">
        <View
          className={`h-6 w-6 items-center justify-center rounded-full ${
            isDone ? "bg-primary" : "border-2 border-primary/40"
          }`}
        >
          {isDone && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
        </View>
        <Text className={`ml-3 flex-1 text-base font-semibold ${isDone ? "text-ink-muted" : "text-ink"}`}>
          {current.title}
        </Text>
      </View>

      {percent === 100 && (
        <Text className="mt-3 text-sm font-semibold text-success">All steps done. You're ready.</Text>
      )}

      <Button
        title={isDone ? "Undo" : "Mark as done"}
        variant={isDone ? "secondary" : "primary"}
        size="sm"
        className="mt-4"
        disabled={!loaded}
        onPress={() => mark(!isDone)}
      />
      <View className="mt-2 flex-row gap-2">
        <Button
          title="Back"
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={!loaded || index === 0}
          onPress={() => go(-1)}
        />
        <Button
          title="Continue"
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={!loaded || index === total - 1}
          onPress={() => go(1)}
        />
      </View>
    </Card>
  );
}
