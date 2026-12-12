import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "./Card";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../theme/colors";

interface SectionCardProps {
  title: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  /** Optional element on the right of the title row (count, link). */
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/** White content card with an icon-pill heading. */
export function SectionCard({ title, icon, right, children, className, delay }: SectionCardProps) {
  return (
    <Card className={className ?? "mt-4"} delay={delay}>
      <View className="mb-3 flex-row items-center">
        {icon && (
          <LinearGradient
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center", marginRight: 10 }}
          >
            <Ionicons name={icon} size={17} color="#FFFFFF" />
          </LinearGradient>
        )}
        <Text className="flex-1 text-base font-bold text-ink">{title}</Text>
        {right}
      </View>
      {children}
    </Card>
  );
}

interface BulletListProps {
  items: string[];
  /** "check" = green ticks (benefits), "dot" = brand dots. */
  variant?: "dot" | "check";
}

export function BulletList({ items, variant = "dot" }: BulletListProps) {
  return (
    <View className="gap-2.5">
      {items.map((item, i) => (
        <View key={i} className="flex-row items-start">
          {variant === "check" ? (
            <Ionicons name="checkmark-circle" size={18} color={colors.success} style={{ marginTop: 1 }} />
          ) : (
            <View className="mt-[7px] h-1.5 w-1.5 rounded-full bg-primary" style={{ marginHorizontal: 6 }} />
          )}
          <Text className="ml-2 flex-1 text-sm leading-5 text-ink-soft">{item}</Text>
        </View>
      ))}
    </View>
  );
}
