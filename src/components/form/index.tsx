import { useState } from "react";
import { View, Text, TouchableOpacity, Switch, TextInput } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../ui/GradientHero";
import { useLightStatusBar } from "../../hooks/useLightStatusBar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, gradients } from "../../theme/colors";
import { PressableScale } from "../animation/PressableScale";
import { RevealText } from "../ui/RevealText";
import { WaveItem } from "../animation/WaveItem";

/**
 * Standard sub-screen header: the navy → blue → violet gradient hero (same as
 * the Home tab) with a round glass back button, an optional right slot, and a
 * large white title underneath. Right-slot icons should be white (use
 * <HeaderIconButton>).
 *
 * Every screen renders this inside a `<View style={{ paddingTop: insets.top }}>`.
 * The hero pulls itself up by that inset so the gradient runs under the status
 * bar instead of leaving a plain strip above it.
 */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  useLightStatusBar();
  return (
    <GradientHero
      radius={28}
      style={{
        marginTop: -insets.top,
        paddingTop: insets.top + 10,
        paddingHorizontal: 16,
        paddingBottom: 22,
      }}
    >
      <View className="flex-row items-center justify-between">
        <PressableScale
          className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
          onPress={onBack ?? (() => router.back())}
          scaleTo={0.9}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </PressableScale>
        {right ? <View className="flex-row items-center gap-2">{right}</View> : null}
      </View>
      <RevealText
        className="mt-4 text-[26px] font-extrabold text-white"
        style={{ letterSpacing: -0.4 }}
        text={title}
      />
      {subtitle ? <Text className="mt-1 text-sm text-white/75">{subtitle}</Text> : null}
    </GradientHero>
  );
}

/** Round glass icon button for the right slot of a gradient header. */
export function HeaderIconButton({
  icon,
  onPress,
  accessibilityLabel,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
  accessibilityLabel: string;
}) {
  return (
    <PressableScale
      className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
      onPress={onPress}
      scaleTo={0.9}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Ionicons name={icon} size={20} color="#FFFFFF" />
    </PressableScale>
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
      {opts.map((o, i) => {
        const active = value.includes(o.value);
        return (
          <WaveItem key={o.value} index={i}>
          <TouchableOpacity
            onPress={() => toggle(o.value)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            className="mb-2 mr-2"
          >
            {active ? (
              <LinearGradient
                colors={gradients.cta}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", alignItems: "center" }}
              >
                <Ionicons name="checkmark" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text className="text-sm font-semibold text-white">{o.label}</Text>
              </LinearGradient>
            ) : (
              <View className="rounded-full border border-border bg-surface px-3.5 py-2">
                <Text className="text-sm font-medium text-ink-soft">{o.label}</Text>
              </View>
            )}
          </TouchableOpacity>
          </WaveItem>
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
        <TouchableOpacity onPress={add} accessibilityRole="button" accessibilityLabel="Add">
          <LinearGradient
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ height: 52, width: 52, borderRadius: 14, alignItems: "center", justifyContent: "center" }}
          >
            <Ionicons name="add" size={24} color="#FFFFFF" />
          </LinearGradient>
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
