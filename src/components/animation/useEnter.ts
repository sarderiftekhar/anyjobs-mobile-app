import { useEffect } from "react";
import {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";
import { introRemainingMs } from "./introState";

/**
 * Mount-once entrance built from a plain animated style (opacity + transform),
 * so it runs on web as well as iOS/Android (Reanimated layout animations are
 * off on web, see entrance.ts). Plays once when the component mounts; with
 * the system "Reduce motion" on, it jumps straight to the end.
 *
 * Motion is spring-driven: it overshoots a touch and settles, so things feel
 * fluid rather than stopping dead. When both `x` and `y` are given the item
 * travels on a curve (x eases linearly, y quadratically), and `rotate` turns
 * it into place, which together give the "swirl" entrance.
 */
export interface EnterOptions {
  delay?: number;
  /** Start offset in px (moves to 0). */
  x?: number;
  y?: number;
  /** Start scale (moves to 1). */
  scale?: number;
  /** Start rotation in degrees (moves to 0). */
  rotate?: number;
  /** Rough length of the settle in ms. */
  duration?: number;
  /** Bouncier pop (lower damping) for small things like tab icons. */
  spring?: boolean;
  enabled?: boolean;
}

export function useEnter({
  delay = 0,
  x = 0,
  y = 0,
  scale = 1,
  rotate = 0,
  duration = 520,
  spring = false,
  enabled = true,
}: EnterOptions = {}) {
  const p = useSharedValue(enabled ? 0 : 1);

  useEffect(() => {
    if (!enabled) return;
    p.value = withDelay(
      introRemainingMs() + delay,
      withSpring(1, {
        duration: spring ? 480 : duration,
        dampingRatio: spring ? 0.45 : 0.62,
        reduceMotion: ReduceMotion.System,
      })
    );
    // Mount-only by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return useAnimatedStyle(() => {
    const r = 1 - p.value; // 1 → 0, dips a little below 0 on the overshoot
    return {
      opacity: Math.min(1, Math.max(0, p.value * 1.6)),
      transform: [
        { translateX: x * r },
        // Squared (sign kept) so x and y arrive at different rates: a curve.
        { translateY: x !== 0 ? y * r * Math.abs(r) : y * r },
        { rotate: `${rotate * r}deg` },
        { scale: scale + (1 - scale) * p.value },
      ],
    };
  });
}

/** Delays for the layered build-up. */
export const BUILD = {
  /** Surface (card / hero block) starts. */
  surface: 0,
  /** Content on that surface fades in after the surface has mostly risen. */
  content: 170,
  /** Gap between words in a headline reveal. */
  word: 75,
  /** Gap between chips in a wave. */
  chip: 45,
  /** Gap between tab bar icons. */
  tab: 70,
} as const;
