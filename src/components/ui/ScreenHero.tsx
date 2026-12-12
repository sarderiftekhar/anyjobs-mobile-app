import { View, TouchableOpacity, type ViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { colors } from "../../theme/colors";
import { GradientHero } from "./GradientHero";
import type { SharedValue } from "react-native-reanimated";
import { useLightStatusBar } from "../../hooks/useLightStatusBar";

/**
 * Gradient hero for inner pages (navy → blue → violet, see GradientHero). Children sit on a dark backdrop, so use
 * text-white / text-white/80 / text-white/60 inside.
 *
 * `overlap` adds bottom padding so the next block can pull up over the
 * rounded edge with a negative top margin (e.g. `-mt-8`).
 */
interface ScreenHeroProps extends ViewProps {
  children?: React.ReactNode;
  /** Icon buttons on the right of the top row. */
  actions?: React.ReactNode;
  /** Show the back button. Default true. */
  showBack?: boolean;
  onBack?: () => void;
  /** Extra bottom space for an overlapping card. Default true. */
  overlap?: boolean;
  /** Scroll offset (useAnimatedScrollHandler) for the pull-down stretch. */
  scrollY?: SharedValue<number>;
}

export function ScreenHero({
  children,
  actions,
  showBack = true,
  onBack,
  overlap = true,
  scrollY,
  className,
  ...props
}: ScreenHeroProps) {
  const insets = useSafeAreaInsets();

  useLightStatusBar();

  return (
    <GradientHero
      scrollY={scrollY}
      style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: overlap ? 56 : 24 }}
    >
      <View className={className} {...props}>
        {(showBack || actions) && (
          <View className="flex-row items-center justify-between">
            {showBack ? (
              <HeroIconButton
                icon="arrow-back"
                accessibilityLabel="Go back"
                onPress={onBack ?? (() => router.back())}
              />
            ) : (
              <View />
            )}
            {actions ? <View className="flex-row gap-2">{actions}</View> : null}
          </View>
        )}

        {children}
      </View>
    </GradientHero>
  );
}

interface HeroIconButtonProps {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
  accessibilityLabel: string;
  /** Icon colour override, e.g. danger for a filled heart. */
  color?: string;
}

/** Round glass button for dark heroes (bg-black/20 + hairline, per §9). */
export function HeroIconButton({ icon, onPress, accessibilityLabel, color }: HeroIconButtonProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={4}
      className="h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/20"
    >
      <Ionicons name={icon} size={20} color={color ?? colors.text.inverse} />
    </TouchableOpacity>
  );
}
