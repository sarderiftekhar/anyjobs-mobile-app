import { useCallback } from "react";
import { StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

type Kind = "slide" | "rise" | "fade";

const DURATION = 300;
const EASE = Easing.out(Easing.cubic);

/**
 * Web only. The native stack's screen animations don't run in a browser, so
 * screens would just swap. This plays a matching entrance each time a screen
 * comes into focus (when opened, and when you go back to it):
 *   slide: in from the right (sideways pushes)
 *   rise:  up from below (modals, auth screens)
 *   fade:  fade only
 * Off with "Reduce motion".
 */
export function WebScreenTransition({ kind, children }: { kind: Kind; children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const p = useSharedValue(reduceMotion ? 1 : 0);

  useFocusEffect(
    useCallback(() => {
      if (reduceMotion) return;
      p.value = 0;
      p.value = withTiming(1, { duration: DURATION, easing: EASE });
    }, [reduceMotion, p]),
  );

  const style = useAnimatedStyle(() => {
    const rest = 1 - p.value;
    return {
      opacity: 0.2 + 0.8 * p.value,
      transform: [
        { translateX: kind === "slide" ? rest * 48 : 0 },
        { translateY: kind === "rise" ? rest * 28 : 0 },
      ],
    };
  });

  return <Animated.View style={[s.fill, style]}>{children}</Animated.View>;
}

/** Which web entrance matches a screen's native animation options. */
export function webKindFor(options: { animation?: string; presentation?: string }): Kind | null {
  const { animation, presentation } = options;
  if (animation === "none") return null;
  if (presentation?.includes("modal")) return "rise";
  if (animation === "fade") return "fade";
  if (animation === "fade_from_bottom" || animation === "slide_from_bottom") return "rise";
  return "slide";
}

const s = StyleSheet.create({
  fill: { flex: 1 },
});
