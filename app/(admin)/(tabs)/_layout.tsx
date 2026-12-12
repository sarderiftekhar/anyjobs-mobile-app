import { Platform, StyleSheet, View } from "react-native";
import { Tabs } from "expo-router";
import Animated from "react-native-reanimated";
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
  // Icons pop in one after another when the bar first appears.
  const popIn = useEnter({ delay: 140 + index * BUILD.tab, scale: 0.4, y: 6, spring: true });

  return (
    <Animated.View style={popIn}>
    <View className="items-center justify-center overflow-hidden rounded-2xl px-4 py-1.5">
      {focused && (
        <LinearGradient
          colors={gradients.ctaSoft}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      <Ionicons name={name} size={22} color={color} />
    </View>
    </Animated.View>
  );
}

export default function AdminTabLayout() {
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
        tabBarLabelStyle: {
          fontSize: 11,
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
    </Tabs>
  );
}
