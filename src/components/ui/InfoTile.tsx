import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../theme/colors";

type Tone = "primary" | "success" | "warning" | "danger" | "neutral";

const toneStyles: Record<Tone, { bg: string; icon: string; value: string }> = {
  primary: { bg: "bg-primary/10", icon: colors.primary.DEFAULT, value: "text-ink" },
  success: { bg: "bg-success/10", icon: colors.success, value: "text-ink" },
  warning: { bg: "bg-warning/15", icon: colors.warning, value: "text-ink" },
  danger: { bg: "bg-danger/10", icon: colors.danger, value: "text-danger" },
  neutral: { bg: "bg-background", icon: colors.ink.muted, value: "text-ink" },
};

interface InfoTileProps {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: string;
  tone?: Tone;
  /** Span the full row instead of half. */
  wide?: boolean;
}

/**
 * Icon + small label + value, for fact grids (job meta, stats). Put several
 * inside <InfoTileGrid> to get a two-column layout.
 */
export function InfoTile({ icon, label, value, tone = "primary", wide = false }: InfoTileProps) {
  const t = toneStyles[tone];
  return (
    <View className="flex-row items-center py-1.5" style={{ width: wide ? "100%" : "50%" }}>
      <View className={`mr-2.5 h-9 w-9 items-center justify-center rounded-xl ${t.bg}`}>
        <Ionicons name={icon} size={18} color={t.icon} />
      </View>
      <View className="flex-1 pr-2">
        <Text className="text-[11px] font-medium uppercase tracking-wide text-ink-muted" numberOfLines={1}>
          {label}
        </Text>
        <Text className={`text-sm font-semibold ${t.value}`} numberOfLines={2}>
          {value}
        </Text>
      </View>
    </View>
  );
}

export function InfoTileGrid({ children }: { children: React.ReactNode }) {
  return <View className="flex-row flex-wrap">{children}</View>;
}
