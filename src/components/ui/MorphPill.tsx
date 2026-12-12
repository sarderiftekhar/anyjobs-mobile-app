import { useEffect, useState } from "react";
import { View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  ReduceMotion,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  runOnJS,
} from "react-native-reanimated";
import { introRemainingMs } from "../animation/introState";

interface MorphPillProps {
  children: React.ReactNode;
  /** Height of the pill (the circle it starts as is this wide). */
  height: number;
  /** Stretch to the parent's width instead of the content's natural width. */
  fill?: boolean;
  /** Fill of the circle (match the button's own background). */
  color: string;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Circle → pill entrance (from the reference video): the button first shows
 * as a small circle, then stretches sideways into the full pill while its
 * label fades in. Wrap a pill-shaped button with it. Plays once on mount;
 * with "Reduce motion" on it shows the full pill right away.
 */
export function MorphPill({ children, height, fill = false, color, delay = 200, style }: MorphPillProps) {
  const [width, setWidth] = useState(0);
  const [done, setDone] = useState(false);
  const p = useSharedValue(0);

  useEffect(() => {
    if (!width) return;
    p.value = withDelay(
      introRemainingMs() + delay,
      // Spring: the pill stretches a touch past full width and wobbles back.
      withSpring(
        1,
        { duration: 650, dampingRatio: 0.55, reduceMotion: ReduceMotion.System },
        (finished) => {
          if (finished) runOnJS(setDone)(true);
        }
      )
    );
    // Starts once the full width is known.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  const onLayout = (e: LayoutChangeEvent) => {
    if (!width) setWidth(e.nativeEvent.layout.width);
  };

  const clip = useAnimatedStyle(() => ({
    width: width ? interpolate(p.value, [0, 1], [height, width], "extend") : undefined,
    opacity: width ? interpolate(p.value, [0, 0.15], [0, 1], "clamp") : 0,
    transform: [{ scale: interpolate(p.value, [0, 0.2], [0.6, 1], "clamp") }],
  }));
  // Keep the content centred in the growing clip.
  const content = useAnimatedStyle(() => {
    const clipW = width ? interpolate(p.value, [0, 1], [height, width], "extend") : 0;
    return {
      opacity: interpolate(p.value, [0.55, 1], [0, 1], "clamp"),
      transform: [{ translateX: (clipW - width) / 2 }],
    };
  });

  // Finished: render the real thing, unclipped (lets e.g. a multiline input grow).
  if (done) return <View style={[fill ? { alignSelf: "stretch" } : { alignSelf: "flex-start" }, style]}>{children}</View>;

  return (
    <View style={[fill ? { alignSelf: "stretch" } : { alignSelf: "flex-start" }, style]}>
      {/* Measure the full pill once, invisibly. */}
      {!width && (
        <View onLayout={onLayout} style={{ opacity: 0, position: fill ? "relative" : "absolute" }} pointerEvents="none">
          {children}
        </View>
      )}
      {width > 0 && (
        <Animated.View
          style={[
            { height, borderRadius: height / 2, overflow: "hidden", alignSelf: "center", backgroundColor: color },
            clip,
          ]}
        >
          <Animated.View style={[{ width }, content]}>{children}</Animated.View>
        </Animated.View>
      )}
    </View>
  );
}
