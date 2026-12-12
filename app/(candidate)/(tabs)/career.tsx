import { View, Text, ScrollView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../../../src/components/ui/GradientHero";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";
import { PressableScale } from "../../../src/components/animation/PressableScale";
import { useCandidateTabBar } from "../../../src/hooks/useCandidateTabBar";
import { RevealText } from "../../../src/components/ui/RevealText";

const TOOLS: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
  route: string;
}[] = [
  {
    icon: "clipboard-outline",
    label: "Interview prep",
    description: "Practice questions and mock interviews",
    route: "/(candidate)/interview-prep",
  },
  {
    icon: "bar-chart-outline",
    label: "Profile insights",
    description: "How employers find and view your profile",
    route: "/(candidate)/profile/insights",
  },
];

/** Career tab: tools for getting noticed and preparing for interviews. */
export default function CareerScreen() {
  const insets = useSafeAreaInsets();
  const tabBar = useCandidateTabBar();

  useLightStatusBar();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingBottom: tabBar.height + 24 }}
      showsVerticalScrollIndicator={false}
    >
      <GradientHero style={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 56 }}>
        <RevealText
          className="text-[28px] font-extrabold text-white"
          style={{ letterSpacing: -0.4 }}
          text="Career"
        />
      </GradientHero>

      <View className="-mt-9 gap-3 px-4">
        {TOOLS.map((t, i) => (
          <PressableScale
            key={t.route}
            className="flex-row items-center rounded-3xl border border-border bg-surface p-4"
            style={i === 0 ? shadows.cardHover : shadows.card}
            onPress={() => router.push(t.route as never)}
            scaleTo={0.975}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={t.label}
            accessibilityHint={t.description}
          >
            <LinearGradient
              colors={i % 2 === 0 ? gradients.cta : gradients.logo}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", marginRight: 14 }}
            >
              <Ionicons name={t.icon} size={22} color="#FFFFFF" />
            </LinearGradient>
            <View className="flex-1 pr-3">
              <Text className="text-base font-bold text-ink">{t.label}</Text>
              <Text className="mt-0.5 text-xs leading-4 text-ink-muted">{t.description}</Text>
            </View>
            <View className="h-8 w-8 items-center justify-center rounded-full bg-violet-light">
              <Ionicons name="chevron-forward" size={16} color={colors.violet.DEFAULT} />
            </View>
          </PressableScale>
        ))}
      </View>
    </ScrollView>
  );
}
