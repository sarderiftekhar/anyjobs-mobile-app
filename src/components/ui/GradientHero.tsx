import { useCallback, useEffect, useId, useState } from "react";
import { StyleSheet, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useFocusEffect } from "expo-router";
import { gradients } from "../../theme/colors";
import { useEnter, BUILD } from "../animation/useEnter";
import { introRemainingMs } from "../animation/introState";

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Room below the hero for the wave to swell into. */
const OVER = 28;
/** Wave height at rest (gentle drift). */
const AMP_REST = 4;
/** Wave height right after the screen opens (it ripples down to rest). */
const AMP_START = 20;
/** One slow drift cycle. */
const DRIFT_MS = 7000;
const STOPS = [0, 0.35, 0.75, 1];

interface GradientHeroProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /**
   * Depth of the liquid bottom edge (how far its sides curve up). Default 32.
   * 0 gives a plain full-bleed surface with no edge (e.g. a full-screen hero).
   */
  radius?: number;
  /**
   * Scroll offset of the screen's scroll view (from useAnimatedScrollHandler).
   * When given, pulling down past the top stretches the hero and makes the
   * liquid edge swell.
   */
  scrollY?: SharedValue<number>;
}

/**
 * Builds the hero outline: a flat top and a liquid bottom edge. The edge is a
 * soft bowl (sides raised by `depth`) with two travelling waves on it, pinned
 * at both ends.
 */
function heroPath(W: number, H: number, depth: number, amp: number, phase: number) {
  "worklet";
  const R = Math.min(depth, W / 4);
  const point = (x: number) => {
    const u = W ? x / W : 0;
    const pin = Math.sin(Math.PI * u);
    // Rounded corners (quarter circle of radius R) plus a slight sag.
    const dx = Math.min(x, W - x);
    const corner = R > 0 && dx < R ? R - Math.sqrt(R * R - (R - dx) * (R - dx)) : 0;
    const sag = depth * 0.25 * (1 - pin);
    const wave =
      (amp * Math.sin(2 * Math.PI * 1.2 * u + phase) +
        0.45 * amp * Math.sin(2 * Math.PI * 2.6 * u - 2 * phase)) *
      pin;
    return ` L${x.toFixed(1)} ${(H - corner - sag + wave).toFixed(1)}`;
  };
  let d = `M0 0 L${W} 0`;
  // Dense samples through the corners, wider ones across the middle.
  const C = 8;
  const M = 28;
  for (let i = 0; i <= C; i++) d += point(W - (R * i) / C);
  for (let i = 1; i < M; i++) d += point(W - R - ((W - 2 * R) * i) / M);
  for (let i = C; i >= 0; i--) d += point((R * i) / C);
  return d + " Z";
}

/**
 * The navy → blue → violet hero surface (the only gradient in the app), with
 * a liquid bottom edge.
 *  - Opening: the surface rises in, its content follows, and the edge ripples
 *    like disturbed water before settling.
 *  - While the screen is open: the edge drifts slowly (paused when the screen
 *    loses focus, and off with the system "Reduce motion").
 *  - Pulling down (with `scrollY`): the surface stretches and the edge swells.
 * Text on it must be white.
 */
export function GradientHero({ children, style, radius = 32, scrollY }: GradientHeroProps) {
  const surfaceIn = useEnter({ y: 28, scale: 0.98, duration: 480 });
  const contentIn = useEnter({ delay: BUILD.content, y: 14, scale: 0.97, duration: 440 });
  const reduceMotion = useReducedMotion();
  const liquid = radius > 0;

  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (Math.abs(width - size.w) > 0.5 || Math.abs(height - size.h) > 0.5) setSize({ w: width, h: height });
  };

  const gradId = `hero${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const amp = useSharedValue(liquid && !reduceMotion ? AMP_START : AMP_REST);
  const phase = useSharedValue(0);

  // Ripple once on open: from a big swell down to the resting drift.
  useEffect(() => {
    if (!liquid || reduceMotion) return;
    amp.value = withDelay(
      introRemainingMs() + 120,
      withSpring(AMP_REST, { duration: 900, dampingRatio: 0.22, reduceMotion: ReduceMotion.System })
    );
    // Mount-only by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Slow drift while the screen is in front; stop when it isn't.
  useFocusEffect(
    useCallback(() => {
      if (!liquid || reduceMotion) return;
      const from = phase.value % (2 * Math.PI);
      phase.value = from;
      phase.value = withRepeat(
        withTiming(from + 2 * Math.PI, { duration: DRIFT_MS, easing: Easing.linear }),
        -1,
        false
      );
      return () => cancelAnimation(phase);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [liquid, reduceMotion])
  );

  const W = size.w;
  const H = size.h;

  const pathProps = useAnimatedProps(() => {
    const pull = scrollY ? Math.max(0, -scrollY.value) : 0;
    const a = liquid ? amp.value + Math.min(16, pull * 0.15) : 0;
    return { d: heroPath(W, H, liquid ? radius : 0, a, phase.value) };
  });

  // Pull-down stretch: grow upward (the bottom edge stays put).
  const stretch = useAnimatedStyle(() => {
    const pull = scrollY ? Math.max(0, -scrollY.value) : 0;
    if (!H || !pull) return { transform: [{ translateY: 0 }, { scaleY: 1 }] };
    const k = 1 + pull / H;
    const c = (H + OVER) / 2;
    return { transform: [{ translateY: -(H - c) * (k - 1) }, { scaleY: k }] };
  });

  return (
    <Animated.View style={style} onLayout={onLayout}>
      {W > 0 && H > 0 && (
        <Animated.View pointerEvents="none" style={[s.bg, { height: H + OVER }, surfaceIn]}>
          <Animated.View style={[StyleSheet.absoluteFill, stretch]}>
            <Svg width={W} height={H + OVER}>
              <Defs>
                <LinearGradient id={gradId} x1={0} y1={0} x2={W} y2={H} gradientUnits="userSpaceOnUse">
                  {gradients.hero.map((c, i) => (
                    <Stop key={c} offset={STOPS[i]} stopColor={c} />
                  ))}
                </LinearGradient>
              </Defs>
              <AnimatedPath animatedProps={pathProps} fill={`url(#${gradId})`} />
            </Svg>
          </Animated.View>
        </Animated.View>
      )}
      <Animated.View style={contentIn}>{children}</Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  bg: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
  },
});
