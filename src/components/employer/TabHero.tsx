import { View, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GradientHero } from "../ui/GradientHero";
import { PressableScale } from "../animation/PressableScale";
import { useLightStatusBar } from "../../hooks/useLightStatusBar";
import { colors } from "../../theme/colors";
import { RevealText } from "../ui/RevealText";

/**
 * Gradient hero for employer/admin tab screens: big white title, optional
 * right slot and an optional row below (filter chips). Runs under the status
 * bar, so the screen itself should not add `paddingTop: insets.top`.
 */
export function TabHero({
  title,
  subtitle,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  useLightStatusBar();
  return (
    <GradientHero
      radius={28}
      style={{ paddingTop: insets.top + 14, paddingHorizontal: 16, paddingBottom: children ? 14 : 22 }}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <RevealText
            className="text-[28px] font-extrabold text-white"
            style={{ letterSpacing: -0.4 }}
            text={title}
          />
          {subtitle ? <Text className="mt-0.5 text-sm text-white/75">{subtitle}</Text> : null}
        </View>
        {right}
      </View>
      {children ? <View className="mt-4">{children}</View> : null}
    </GradientHero>
  );
}

/** Frosted filter chip for use on the gradient hero; active = solid white. */
export function GlassChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      className={`rounded-full px-4 py-2 ${active ? "bg-white" : "border border-white/20 bg-black/20"}`}
    >
      <Text
        className="text-[13px] font-semibold"
        style={{ color: active ? colors.primary.DEFAULT : "#FFFFFF" }}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

/** White pill CTA for the hero's right slot (gradient surfaces). */
export function HeroPillButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon?: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.94}
      accessibilityRole="button"
      className="flex-row items-center rounded-full bg-white px-4 py-2.5"
    >
      {icon}
      <Text className="ml-1 text-sm font-bold text-primary">{label}</Text>
    </PressableScale>
  );
}
