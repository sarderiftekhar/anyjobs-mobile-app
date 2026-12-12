import { View, type ViewProps } from "react-native";
import Animated from "react-native-reanimated";
import { useEnter, BUILD } from "../animation/useEnter";
import { shadows } from "../../theme/shadows";
import { splitLayoutClasses } from "../../lib/layoutClasses";

interface CardProps extends ViewProps {
  children: React.ReactNode;
  variant?: "default" | "flat" | "elevated";
  /** Fade/rise in when the card mounts (Reanimated entering). Default true. */
  animated?: boolean;
  /** Entrance delay in ms (e.g. for staggering cards in a list). */
  delay?: number;
}

export function Card({
  children,
  variant = "default",
  animated = true,
  delay = 0,
  className,
  style,
  ...props
}: CardProps) {
  // Layout animations only run on mount, so a re-render or refetch never
  // replays them. Memoised so we don't rebuild the animation every render.
  // Layered build-up: the plain surface rises in, then its content fades in.
  const surfaceIn = useEnter({ delay, x: 16, y: 30, rotate: 2.5, scale: 0.93, enabled: animated });
  const contentIn = useEnter({ delay: delay + BUILD.content, y: 6, duration: 360, enabled: animated });

  const shadowStyle =
    variant === "elevated"
      ? shadows.cardHover
      : variant === "default"
        ? shadows.card
        : undefined;

  // Layout classes (flex-1, margins, width) size the animated wrapper in its
  // parent; the rest style the card surface.
  const { outer, inner } = splitLayoutClasses(className);

  const card = (
    <Animated.View style={[shadowStyle, outer ? { flexGrow: 1 } : null, style, surfaceIn]}>
      <View
        className={`rounded-2xl bg-surface p-4 ${
          variant === "flat" ? "" : "border border-border"
        } ${inner}`}
        {...props}
      >
        <Animated.View style={contentIn}>{children}</Animated.View>
      </View>
    </Animated.View>
  );

  return outer ? <View className={outer}>{card}</View> : card;
}
