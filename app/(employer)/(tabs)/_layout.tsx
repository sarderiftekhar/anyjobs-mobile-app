import { useEffect } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Tabs } from "expo-router";
import { useEnter, BUILD } from "../../../src/components/animation/useEnter";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";
import { useTabTransition } from "../../../src/lib/transitions";

function TabIcon({
  name,
  color,
  focused,
  index = 0,
}: {
  name: keyof typeof Ionicons.glyphMap;
  color: string;
  focused: boolean;
  index?: number;
}) {
  // Focus springs the icon up and fades the tint pill in (UI thread).
  const progress = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    progress.value = withSpring(focused ? 1 : 0, {
      damping: focused ? 11 : 18,
      stiffness: 240,
      mass: 0.7,
      reduceMotion: ReduceMotion.System,
    });
  }, [focused, progress]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, progress.value)),
  }));
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.9 + 0.1 * progress.value }],
  }));

  // Icons pop in one after another when the bar first appears.
  const popIn = useEnter({ delay: 140 + index * BUILD.tab, scale: 0.4, y: 6, spring: true });

  return (
    <Animated.View style={popIn}>
    <View className="items-center justify-center rounded-xl px-4 py-1.5">
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, ts.pill, pillStyle]}>
        <LinearGradient
          colors={gradients.ctaSoft}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1, borderRadius: 16 }}
        />
      </Animated.View>
      <Animated.View style={iconStyle}>
        <Ionicons name={name} size={22} color={color} />
      </Animated.View>
    </View>
    </Animated.View>
  );
}

const ts = StyleSheet.create({
  // Matches the previous "rounded-xl bg-primary/10" focus pill.
  pill: {
    borderRadius: 16,
  },
});

export default function EmployerTabLayout() {
  const insets = useSafeAreaInsets();
  const tabTransition = useTabTransition();
  const bottomInset = insets.bottom + (Platform.OS === "android" ? 12 : 0);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        ...tabTransition,
        tabBarActiveTintColor: colors.primary.DEFAULT,
        tabBarInactiveTintColor: "#B0B0B0",
        tabBarStyle: {
          borderTopWidth: 0,
          backgroundColor: colors.surface,
          height: 65 + bottomInset,
          paddingBottom: 10 + bottomInset,
          paddingTop: 6,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          ...shadows.tab,
        },
        // "Dashboard"/"Applicants" must fit a fifth of a 320pt screen: same
        // label size as the candidate bar, no side padding on the items, and
        // no system font scaling inside this fixed-height bar.
        tabBarAllowFontScaling: false,
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarLabelStyle: {
          fontSize: 10,
          fontFamily: Platform.OS === "web" ? "Satoshi" : "Satoshi-Bold",
          fontWeight: Platform.OS === "web" ? "700" : "normal",
          marginTop: -2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "grid" : "grid-outline"} color={color} focused={focused} index={0} />
          ),
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: "Jobs",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "briefcase" : "briefcase-outline"} color={color} focused={focused} index={1} />
          ),
        }}
      />
      <Tabs.Screen
        name="applicants"
        options={{
          title: "Applicants",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "people" : "people-outline"} color={color} focused={focused} index={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: "Messages",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "chatbubble" : "chatbubble-outline"} color={color} focused={focused} index={3} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "business" : "business-outline"} color={color} focused={focused} index={4} />
          ),
        }}
      />
    </Tabs>
  );
}
