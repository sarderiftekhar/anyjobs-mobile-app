import { useEffect } from "react";
import { Platform, StyleSheet } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Tabs } from "expo-router";
import { useEnter, BUILD } from "../../../src/components/animation/useEnter";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { gradients } from "../../../src/theme/colors";
import { useCandidateTabBar } from "../../../src/hooks/useCandidateTabBar";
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
  // Both the scale and the tint run on the UI thread (Reanimated).
  const scale = useSharedValue(focused ? 1 : 0.9);
  const bgOpacity = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    scale.value = withSpring(focused ? 1 : 0.85, {
      damping: focused ? 10 : 18,
      stiffness: 260,
      mass: 0.7,
      reduceMotion: ReduceMotion.System,
    });
    bgOpacity.value = withTiming(focused ? 1 : 0, {
      duration: 200,
      reduceMotion: ReduceMotion.System,
    });
  }, [focused, scale, bgOpacity]);

  const wrapStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const bgStyle = useAnimatedStyle(() => ({ opacity: bgOpacity.value }));

  // Icons pop in one after another when the bar first appears.
  const popIn = useEnter({ delay: 140 + index * BUILD.tab, scale: 0.4, y: 6, spring: true });

  return (
    <Animated.View style={popIn}>
    <Animated.View style={[ts.iconWrap, wrapStyle]}>
      <Animated.View pointerEvents="none" style={[ts.iconBg, bgStyle]}>
        <LinearGradient
          colors={gradients.ctaSoft}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1, borderRadius: 12 }}
        />
      </Animated.View>
      <Ionicons name={name} size={21} color={color} />
    </Animated.View>
    </Animated.View>
  );
}

/**
 * Candidate bottom bar, organised by what the candidate is doing:
 * Jobs (find), My Jobs (saved → applied → interviews), Career (get noticed,
 * prepare), Messages, Profile.
 */
export default function CandidateTabLayout() {
  const { height, bottomInset } = useCandidateTabBar();
  const tabTransition = useTabTransition();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        ...tabTransition,
        tabBarActiveTintColor: "#0064EC",
        tabBarInactiveTintColor: "#B8B8B8",
        // The bar has a fixed height, so large system font sizes would clip
        // the labels.
        tabBarAllowFontScaling: false,
        tabBarStyle: [
          ts.tabBar,
          {
            height,
            paddingBottom: 8 + bottomInset,
          },
        ],
        tabBarLabelStyle: ts.tabLabel,
        tabBarItemStyle: ts.tabItem,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Jobs",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "search" : "search-outline"} color={color} focused={focused} index={0} />
          ),
        }}
      />
      <Tabs.Screen
        name="my-jobs"
        options={{
          title: "My Jobs",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "briefcase" : "briefcase-outline"} color={color} focused={focused} index={1} />
          ),
        }}
      />
      <Tabs.Screen
        name="career"
        options={{
          title: "Career",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "rocket" : "rocket-outline"} color={color} focused={focused} index={2} />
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
            <TabIcon name={focused ? "person" : "person-outline"} color={color} focused={focused} index={4} />
          ),
        }}
      />
    </Tabs>
  );
}

const ts = StyleSheet.create({
  tabBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 72,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 8,
    paddingTop: 8,
    paddingHorizontal: 8,
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 12,
  },
  tabLabel: {
    fontSize: 10,
    fontFamily: Platform.OS === "web" ? "Satoshi" : "Satoshi-Bold",
    fontWeight: Platform.OS === "web" ? "700" : "normal",
    marginTop: 2,
    letterSpacing: 0.3,
  },
  tabItem: {
    paddingTop: 4,
  },
  iconWrap: {
    width: 42,
    height: 32,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
  },
});
