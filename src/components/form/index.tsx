import { useState } from "react";
import { View, Text, TouchableOpacity, Switch, TextInput } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../theme/colors";
import { PressableScale } from "../animation/PressableScale";

/**
 * Standard sub-screen header: a brand-tinted band (same family as the Profile
 * tab's hero) with a round back button, an optional right slot, and a large
 * title underneath.
 *
 * Every screen renders this inside a `<View style={{ paddingTop: insets.top }}>`.
 * The band pulls itself up by that inset so the tint runs under the status bar
 * instead of leaving a plain strip above it.
 */
export function ScreenHeader({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={["#D6E7FE", colors.primary.light, "#EEF4FD"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        marginTop: -insets.top,
        paddingTop: insets.top + 10,
        paddingHorizontal: 16,
        paddingBottom: 18,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
      }}
    >
      <View className="flex-row items-center justify-between">
        <PressableScale
          className="h-10 w-10 items-center justify-center rounded-full bg-white/80"
          style={{
            shadowColor: colors.brand.navy,
            shadowOpacity: 0.08,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 2 },
            elevation: 2,
          }}
          onPress={onBack ?? (() => router.back())}
          scaleTo={0.9}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.ink.DEFAULT} />
        </PressableScale>
        {right ? <View className="flex-row items-center">{right}</View> : null}
      </View>
      <Text
        className="mt-4 text-2xl font-bold text-ink"
        numberOfLines={2}
        accessibilityRole="header"
      >
        {title}
      </Text>
    </LinearGradient>
  );
}

/** Label + Switch row, with optional helper text. */
export function ToggleRow({
  label,
  description,
  value,
  onValueChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View className="flex-row items-center justify-between border-b border-gray-100 py-3.5">
      <View className="flex-1 pr-4">
        <Text className="text-base text-ink">{label}</Text>
        {description && (
          <Text className="mt-0.5 text-xs text-ink-muted">{description}</Text>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: "#D1D9E6", true: colors.primary.DEFAULT }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

export interface ChipOption {
  label: string;
  value: string;
}

/** Wrapping pressable chips for single/multi select. */
export function ChipSelect({
  options,
  value,
  onChange,
  multiple = true,
}: {
  options: (ChipOption | string)[];
  value: string[];
  onChange: (next: string[]) => void;
  multiple?: boolean;
}) {
  const opts: ChipOption[] = options.map((o) =>
    typeof o === "string" ? { label: o, value: o } : o,
  );

  const toggle = (v: string) => {
    if (value.includes(v)) {
      onChange(value.filter((x) => x !== v));
    } else {
      onChange(multiple ? [...value, v] : [v]);
    }
  };

  return (
    <View className="flex-row flex-wrap">
      {opts.map((o) => {
        const active = value.includes(o.value);
        return (
          <TouchableOpacity
            key={o.value}
            onPress={() => toggle(o.value)}
            className={`mb-2 mr-2 rounded-full border px-3.5 py-2 ${
              active ? "border-primary bg-primary/10" : "border-border bg-surface"
            }`}
          >
            <Text
              className={`text-sm font-medium ${active ? "text-primary" : "text-ink-soft"}`}
            >
              {o.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** Free-text tag input — add chips by typing + Enter / the add button. */
export function TagInput({
  value,
  onChange,
  placeholder = "Add and press +",
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState("");

  const add = () => {
    const t = text.trim();
    if (!t) return;
    if (!value.includes(t)) onChange([...value, t]);
    setText("");
  };

  return (
    <View>
      <View className="flex-row items-center">
        <View className="mr-2 flex-1 flex-row items-center rounded-xl border border-border bg-surface px-4 min-h-[52px]">
          <TextInput
            className="flex-1 text-base text-ink"
            placeholder={placeholder}
            placeholderTextColor={colors.ink.muted}
            value={text}
            onChangeText={setText}
            onSubmitEditing={add}
            returnKeyType="done"
          />
        </View>
        <TouchableOpacity
          onPress={add}
          className="h-[52px] w-[52px] items-center justify-center rounded-xl bg-primary"
        >
          <Ionicons name="add" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {value.length > 0 && (
        <View className="mt-3 flex-row flex-wrap">
          {value.map((tag) => (
            <View
              key={tag}
              className="mb-2 mr-2 max-w-full flex-row items-center rounded-full bg-primary/10 px-3 py-1.5"
            >
              <Text className="mr-1 shrink text-sm font-medium text-primary" numberOfLines={1}>{tag}</Text>
              <TouchableOpacity
                onPress={() => onChange(value.filter((t) => t !== tag))}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${tag}`}
              >
                <Ionicons name="close-circle" size={16} color={colors.primary.DEFAULT} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
