import { View, Text, type StyleProp, type TextStyle } from "react-native";
import Animated from "react-native-reanimated";
import { useEnter, BUILD } from "../animation/useEnter";

export interface RevealPart {
  text: string;
  /** Extra style for this part (e.g. an accent colour on a phrase). */
  style?: StyleProp<TextStyle>;
}

interface RevealTextProps {
  /** Plain text, or parts when some words need their own style. */
  text?: string;
  parts?: RevealPart[];
  className?: string;
  style?: StyleProp<TextStyle>;
  align?: "left" | "center";
  /** Delay before the first word, ms. */
  delay?: number;
  accessibilityRole?: "header" | "text";
}

/**
 * Headline that reveals word by word: each word fades in from faint while
 * rising a few px, one after another (from the reference video). Screen
 * readers get the whole sentence at once.
 */
export function RevealText({
  text,
  parts,
  className,
  style,
  align = "left",
  delay = 120,
  accessibilityRole = "header",
}: RevealTextProps) {
  const segments: RevealPart[] = parts ?? [{ text: text ?? "" }];
  const words: { word: string; style?: StyleProp<TextStyle> }[] = [];
  segments.forEach((seg) => {
    seg.text
      .split(/\s+/)
      .filter(Boolean)
      .forEach((w) => words.push({ word: w, style: seg.style }));
  });
  const full = segments.map((p) => p.text).join(" ");

  return (
    <View
      accessible
      accessibilityRole={accessibilityRole}
      accessibilityLabel={full}
      style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: align === "center" ? "center" : "flex-start" }}
    >
      {words.map((w, i) => (
        <Word
          key={`${i}-${w.word}`}
          word={w.word}
          last={i === words.length - 1}
          delay={delay + i * BUILD.word}
          className={className}
          style={[style, w.style]}
        />
      ))}
    </View>
  );
}

function Word({
  word,
  last,
  delay,
  className,
  style,
}: {
  word: string;
  last: boolean;
  delay: number;
  className?: string;
  style?: StyleProp<TextStyle>;
}) {
  const enter = useEnter({ delay, y: 16, rotate: 8, scale: 0.88, duration: 480 });
  return (
    <Animated.View style={enter} importantForAccessibility="no-hide-descendants">
      <Text className={className} style={style}>
        {last ? word : `${word} `}
      </Text>
    </Animated.View>
  );
}
