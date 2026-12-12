import Animated from "react-native-reanimated";
import type { StyleProp, ViewStyle } from "react-native";
import { useEnter, BUILD } from "./useEnter";

/**
 * One item of a left-to-right wave (chips, tags): fades in while sliding a
 * few px from the left, each a beat after the previous one.
 */
export function WaveItem({
  index,
  delay = 120,
  children,
  style,
}: {
  index: number;
  delay?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  // Cap the stagger so long chip lists don't trickle in for seconds.
  const enter = useEnter({ delay: delay + Math.min(index, 12) * BUILD.chip, x: -18, y: 12, rotate: -9, scale: 0.85, duration: 440 });
  return <Animated.View style={[{ maxWidth: "100%" }, enter, style]}>{children}</Animated.View>;
}
