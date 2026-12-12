import type { ReactNode } from "react";
import { Pressable } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";

interface GlassBubbleProps {
  /** Diameter of the bubble itself (the soft halo spills past it). */
  size: number;
  children?: ReactNode;
  /** Soft press + glow pulse on tap. Default true. */
  interactive?: boolean;
}

const EASE_OUT = Easing.out(Easing.cubic);
const EASE_IN_OUT = Easing.inOut(Easing.quad);

// Point on a circle; angles in degrees, 0 = right, negative = upwards.
function pt(c: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`;
}

function arc(c: number, r: number, from: number, to: number) {
  return `M ${pt(c, r, from)} A ${r} ${r} 0 0 1 ${pt(c, r, to)}`;
}

/**
 * Embossed glass / soap-bubble disc: pale blue translucent body with a bright
 * centre (so content on it stays crisp), cyan glow low-left, a lavender tint,
 * white rim highlights top-right and a soft blue halo around it.
 */
export function GlassBubble({ size, children, interactive = true }: GlassBubbleProps) {
  const pad = size * 0.18; // room for the halo
  const box = size + pad * 2;
  const c = box / 2;
  const r = size / 2;

  // Press depth (1 = resting) and glow pulse strength (0 = none)
  const scale = useSharedValue(1);
  const glow = useSharedValue(0);

  const onPressIn = () => {
    // Sink gently into the glass and start to glow
    scale.value = withTiming(0.95, { duration: 160, easing: EASE_OUT });
    glow.value = withTiming(0.6, { duration: 160, easing: EASE_OUT });
  };

  const onPressOut = () => {
    // Ease back up with no wobble; the glow pulses bright once, then fades
    scale.value = withTiming(1, { duration: 420, easing: EASE_OUT });
    glow.value = withSequence(
      withTiming(1, { duration: 200, easing: EASE_OUT }),
      withTiming(0, { duration: 700, easing: EASE_IN_OUT }),
    );
  };

  const bodyStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: 1 + glow.value * 0.08 }],
  }));

  return (
    <Pressable
      onPressIn={interactive ? onPressIn : undefined}
      onPressOut={interactive ? onPressOut : undefined}
      disabled={!interactive}
      accessible={false}
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      {/* Extra glow that pulses on tap, behind the bubble */}
      <Animated.View
        pointerEvents="none"
        style={[{ position: "absolute", left: -pad, top: -pad, width: box, height: box }, glowStyle]}
      >
        <Svg width={box} height={box}>
          <Defs>
            <RadialGradient id="cjPulse" cx="50%" cy="50%" r="50%">
              <Stop offset="0.55" stopColor="#D4EEFF" stopOpacity="0.9" />
              <Stop offset="0.78" stopColor="#8CCBFF" stopOpacity="0.4" />
              <Stop offset="1" stopColor="#8CCBFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={c} cy={c} r={box / 2} fill="url(#cjPulse)" />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[{ width: size, height: size, alignItems: "center", justifyContent: "center" }, bodyStyle]}
      >
      <Animated.View
        style={{ position: "absolute", left: -pad, top: -pad, width: box, height: box }}
      >
      <Svg width={box} height={box}>
        <Defs>
          <RadialGradient id="cjHalo" cx="50%" cy="50%" r="50%">
            <Stop offset="0.62" stopColor="#BFE6FF" stopOpacity="0.55" />
            <Stop offset="0.8" stopColor="#8CCBFF" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#8CCBFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="cjBody" cx="56%" cy="42%" r="62%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.97" />
            <Stop offset="0.45" stopColor="#F2F8FF" stopOpacity="0.93" />
            <Stop offset="0.72" stopColor="#D6EBFF" stopOpacity="0.86" />
            <Stop offset="0.9" stopColor="#A9D6FA" stopOpacity="0.85" />
            <Stop offset="1" stopColor="#7EC3F5" stopOpacity="0.95" />
          </RadialGradient>
          <RadialGradient id="cjCyan" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#3FE0FF" stopOpacity="0.85" />
            <Stop offset="0.5" stopColor="#5ACDFF" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#5ACDFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="cjLilac" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#C9C2FF" stopOpacity="0.4" />
            <Stop offset="1" stopColor="#C9C2FF" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* Soft halo around the bubble */}
        <Circle cx={c} cy={c} r={box / 2} fill="url(#cjHalo)" />
        {/* Glass body */}
        <Circle cx={c} cy={c} r={r} fill="url(#cjBody)" />
        {/* Lavender tint, left of centre */}
        <Ellipse cx={c - r * 0.42} cy={c + r * 0.12} rx={r * 0.38} ry={r * 0.3} fill="url(#cjLilac)" />
        {/* Cyan glow on the lower-left rim, spilling slightly outside */}
        <Ellipse cx={c - r * 0.78} cy={c + r * 0.62} rx={r * 0.42} ry={r * 0.3} fill="url(#cjCyan)" />
        <Ellipse cx={c + r * 0.86} cy={c - r * 0.5} rx={r * 0.22} ry={r * 0.16} fill="url(#cjCyan)" opacity={0.6} />
        {/* Thin crisp edge all round */}
        <Circle cx={c} cy={c} r={r - 0.75} fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.5} />
        {/* Embossed rim highlights, top-right: a soft wide band + a bright line */}
        <Path
          d={arc(c, r * 0.93, -105, 20)}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.35}
          strokeWidth={r * 0.09}
          strokeLinecap="round"
        />
        <Path
          d={arc(c, r * 0.95, -95, 10)}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.95}
          strokeWidth={Math.max(1.5, r * 0.025)}
          strokeLinecap="round"
        />
        <Path
          d={arc(c, r * 0.88, -70, -20)}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.7}
          strokeWidth={Math.max(1, r * 0.015)}
          strokeLinecap="round"
        />
        {/* Shaded inner edge, lower-right, for depth */}
        <Path
          d={arc(c, r * 0.96, 30, 120)}
          fill="none"
          stroke="#4A9BDB"
          strokeOpacity={0.35}
          strokeWidth={Math.max(1.5, r * 0.03)}
          strokeLinecap="round"
        />
      </Svg>
      </Animated.View>
      {children}
      </Animated.View>
    </Pressable>
  );
}
