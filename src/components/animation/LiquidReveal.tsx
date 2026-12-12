import { useEffect, useState } from "react";
import { Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import { WebScreenTransition, webKindFor } from "./WebScreenTransition";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { colors, gradients } from "../../theme/colors";
import { holdEntrancesFor } from "./introState";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const START_DELAY = 60;
const DURATION = 820;
const STOPS = [0, 0.35, 0.75, 1];

/**
 * A layer of liquid covering the screen from the left up to a wavy edge at
 * `progress` (0 = covers everything, 1 = gone off the left). The edge bows
 * and ripples most in the middle of the drain, like poured liquid.
 */
function liquidPath(W: number, H: number, progress: number, seed: number) {
  "worklet";
  const t = Math.min(1, Math.max(0, progress));
  const swell = Math.sin(Math.PI * t);
  const base = W * (1 - t) - 90 * t; // ends fully off-screen on the left
  const N = 28;
  let d = `M0 0`;
  for (let i = 0; i <= N; i++) {
    const v = i / N;
    const x =
      base +
      70 * swell * Math.sin(Math.PI * v) + // middle lags behind: a drop shape
      26 * swell * Math.sin(2 * Math.PI * 1.4 * v + seed + 6 * t); // ripples
    d += ` L${Math.max(0, x).toFixed(1)} ${(H * v).toFixed(1)}`;
  }
  return d + ` L0 ${H} Z`;
}

/**
 * Page transition for screens pushed onto a stack: the new page arrives under
 * a sheet of the brand liquid (it slides in with the native sideways move),
 * then the liquid drains off to the left with a wavy, rippling edge, a violet
 * trail following it, revealing the page. The page's own entrance animations
 * wait until the liquid starts to drain. Off with "Reduce motion".
 */
function LiquidReveal({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const { width: W, height: H } = useWindowDimensions();
  const [done, setDone] = useState(!!reduceMotion);
  const p = useSharedValue(0);

  // Runs during render, before the page's own effects, so their entrances
  // see the hold.
  useState(() => {
    if (!reduceMotion) holdEntrancesFor(START_DELAY + DURATION * 0.4);
    return null;
  });

  useEffect(() => {
    if (done) return;
    p.value = withDelay(
      START_DELAY,
      withTiming(1, { duration: DURATION, easing: Easing.inOut(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(setDone)(true);
      })
    );
    // Mount-only by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const front = useAnimatedProps(() => ({ d: liquidPath(W, H, p.value / 0.85, 0) }));
  const trail = useAnimatedProps(() => ({ d: liquidPath(W, H, (p.value - 0.15) / 0.85, 2.1) }));

  return (
    <View style={s.fill}>
      {children}
      {!done && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={W} height={H}>
            <Defs>
              <LinearGradient id="liquidReveal" x1={0} y1={0} x2={W} y2={H} gradientUnits="userSpaceOnUse">
                {gradients.hero.map((c, i) => (
                  <Stop key={c} offset={STOPS[i]} stopColor={c} />
                ))}
              </LinearGradient>
            </Defs>
            <AnimatedPath animatedProps={trail} fill={colors.violet.soft} fillOpacity={0.55} />
            <AnimatedPath animatedProps={front} fill="url(#liquidReveal)" />
          </Svg>
        </View>
      )}
    </View>
  );
}

/**
 * `screenLayout` for the app's stacks: wraps every screen that opens with the
 * sideways slide in the liquid reveal. Modals, fades and the tab group are
 * left alone.
 */
export function liquidScreenLayout({
  children,
  options,
}: {
  children: React.ReactElement;
  options: { animation?: string; presentation?: string };
}) {
  const sideways = options.animation === "slide_from_right" && !options.presentation?.includes("modal");
  const screen = sideways ? <LiquidReveal>{children}</LiquidReveal> : children;
  // In a browser the native stack doesn't animate, so add a web entrance.
  if (Platform.OS === "web") {
    const kind = webKindFor(options);
    if (kind) return <WebScreenTransition kind={kind}>{screen}</WebScreenTransition>;
  }
  return screen;
}

const s = StyleSheet.create({
  fill: { flex: 1 },
});
