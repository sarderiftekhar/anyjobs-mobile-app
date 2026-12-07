import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions } from "react-native";
import Animated, {
  Extrapolation,
  ReduceMotion,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Tabs, router, useSegments } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useCandidateTabBar } from "../../../src/hooks/useCandidateTabBar";
import { useTabTransition } from "../../../src/lib/transitions";

const ACTIVE = "#0064EC";
const INACTIVE = "#B8B8B8";

type TabMenuItem = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  href: string;
};

/** The three screens the Jobs tab's pop-up menu leads to. */
const JOBS_MENU: TabMenuItem[] = [
  { key: "index", label: "Find jobs", icon: "search-outline", href: "/(candidate)/(tabs)" },
  { key: "applications", label: "Applied", icon: "document-text-outline", href: "/(candidate)/(tabs)/applications" },
  { key: "saved", label: "Saved", icon: "heart-outline", href: "/(candidate)/(tabs)/saved" },
];

/** The career tools the Career tab's pop-up menu leads to. */
const CAREER_MENU: TabMenuItem[] = [
  { key: "interviews", label: "Interviews", icon: "calendar-outline", href: "/(candidate)/interviews" },
  { key: "interview-prep", label: "Interview prep", icon: "clipboard-outline", href: "/(candidate)/interview-prep" },
  { key: "job-alerts", label: "Job alerts", icon: "notifications-outline", href: "/(candidate)/job-alerts" },
  { key: "activities", label: "Activity", icon: "pulse-outline", href: "/(candidate)/activities" },
];

const MENU_WIDTH = 220;
const MENU_EDGE = 12;
/** Number of buttons shown in the bar (Jobs, Career, Messages, Profile). */
const VISIBLE_TABS = 4;

type OpenMenu = "jobs" | "career" | null;

/** Opening: a soft spring with a hint of settle. */
const MENU_SPRING = {
  damping: 18,
  stiffness: 280,
  mass: 0.7,
  reduceMotion: ReduceMotion.System,
} as const;
/** Closing is quicker than opening so the next screen isn't kept waiting. */
const MENU_CLOSE_MS = 140;

/** Pop-up that rises above the tab bar when a menu tab is pressed. */
function TabMenu({
  visible,
  items,
  label,
  current,
  bottom,
  left,
  onClose,
}: {
  visible: boolean;
  items: TabMenuItem[];
  label: string;
  current: string | null;
  bottom: number;
  left: number;
  onClose: () => void;
}) {
  // The Modal stays mounted until the closing animation has finished.
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      progress.value = withSpring(1, MENU_SPRING);
      return;
    }
    progress.value = withTiming(0, { duration: MENU_CLOSE_MS, reduceMotion: ReduceMotion.System });
    const t = setTimeout(() => setMounted(false), MENU_CLOSE_MS);
    return () => clearTimeout(t);
  }, [visible, progress]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 1], Extrapolation.CLAMP),
  }));
  // Rises a little from its tab and grows from its bottom edge as it fades in.
  const menuStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.6], [0, 1], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [14, 0]) },
      { scale: interpolate(progress.value, [0, 1], [0.92, 1]) },
    ],
  }));

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[ts.backdrop, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={`Close ${label} menu`} />
      </Animated.View>
      <Animated.View
        style={[ts.menu, { bottom, left }, menuStyle]}
        accessibilityRole="menu"
        pointerEvents={visible ? "auto" : "none"}
      >
        {items.map((item, i) => {
          const selected = item.key === current;
          return (
            <Pressable
              key={item.key}
              onPress={() => {
                onClose();
                router.navigate(item.href as never);
              }}
              style={({ pressed }) => [
                ts.menuItem,
                i < items.length - 1 && ts.menuDivider,
                selected && ts.menuItemSelected,
                pressed && ts.menuItemPressed,
              ]}
              accessibilityRole="menuitem"
              accessibilityState={{ selected }}
            >
              <Ionicons name={item.icon} size={20} color={selected ? ACTIVE : "#6B7F94"} />
              <Text style={[ts.menuLabel, selected && { color: ACTIVE }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </Animated.View>
    </Modal>
  );
}

function TabIcon({
  name,
  color,
  focused,
}: {
  name: keyof typeof Ionicons.glyphMap;
  color: string;
  focused: boolean;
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

  return (
    <Animated.View style={[ts.iconWrap, wrapStyle]}>
      <Animated.View pointerEvents="none" style={[ts.iconBg, bgStyle]} />
      <Ionicons name={name} size={21} color={color} />
    </Animated.View>
  );
}

export default function CandidateTabLayout() {
  const { height, bottomInset } = useCandidateTabBar();
  const tabTransition = useTabTransition();
  const { width } = useWindowDimensions();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const toggleMenu = (menu: Exclude<OpenMenu, null>) =>
    setOpenMenu((cur) => (cur === menu ? null : menu));

  // Centre each pop-up over its own tab (bar has 8px side padding), kept on screen.
  const tabWidth = (width - 16) / VISIBLE_TABS;
  const menuLeft = (tabIndex: number) =>
    Math.min(
      Math.max(MENU_EDGE, 8 + tabWidth * (tabIndex + 0.5) - MENU_WIDTH / 2),
      Math.max(MENU_EDGE, width - MENU_WIDTH - MENU_EDGE),
    );

  // Find jobs, Applied and Saved all live behind the one Jobs tab, so it shows
  // as active on any of the three.
  const segments = useSegments() as string[];
  const inTabs = segments[1] === "(tabs)";
  const tabRoute = inTabs ? segments[2] ?? "index" : null;
  const currentJobsScreen = JOBS_MENU.some((m) => m.key === tabRoute) ? tabRoute : null;
  const jobsActive = currentJobsScreen !== null;
  const jobsColor = jobsActive ? ACTIVE : INACTIVE;

  return (
    <>
    <Tabs
      screenOptions={{
        headerShown: false,
        ...tabTransition,
        tabBarActiveTintColor: ACTIVE,
        tabBarInactiveTintColor: INACTIVE,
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
          tabBarIcon: () => (
            <TabIcon name={jobsActive ? "briefcase" : "briefcase-outline"} color={jobsColor} focused={jobsActive} />
          ),
          tabBarLabel: () => <Text style={[ts.tabLabel, { color: jobsColor }]}>Jobs</Text>,
          // Pressing Jobs opens the Find jobs / Applied / Saved menu instead of
          // switching screens straight away.
          tabBarButton: (props) => (
            <Pressable
              style={props.style}
              onPress={() => toggleMenu("jobs")}
              accessibilityRole="button"
              accessibilityLabel="Jobs"
              accessibilityHint="Opens Find jobs, Applied and Saved"
              accessibilityState={{ selected: jobsActive, expanded: openMenu === "jobs" }}
              testID={props.testID}
            >
              {props.children}
            </Pressable>
          ),
        }}
      />
      {/* Reached from the Jobs menu; hidden from the bar. */}
      <Tabs.Screen name="applications" options={{ title: "Applied", href: null }} />
      <Tabs.Screen name="saved" options={{ title: "Saved", href: null }} />
      <Tabs.Screen
        name="career"
        options={{
          title: "Career",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "rocket" : "rocket-outline"} color={color} focused={focused} />
          ),
          // Pressing Career opens the career tools menu; the tools themselves
          // are full screens outside the tab bar.
          tabBarButton: (props) => (
            <Pressable
              style={props.style}
              onPress={() => toggleMenu("career")}
              accessibilityRole="button"
              accessibilityLabel="Career"
              accessibilityHint="Opens Interviews, Interview prep, Job alerts and Activity"
              accessibilityState={{ expanded: openMenu === "career" }}
              testID={props.testID}
            >
              {props.children}
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: "Messages",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "chatbubble" : "chatbubble-outline"} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? "person" : "person-outline"} color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
    <TabMenu
      visible={openMenu === "jobs"}
      items={JOBS_MENU}
      label="jobs"
      current={currentJobsScreen}
      bottom={height + 8}
      left={menuLeft(0)}
      onClose={() => setOpenMenu(null)}
    />
    <TabMenu
      visible={openMenu === "career"}
      items={CAREER_MENU}
      label="career"
      current={null}
      bottom={height + 8}
      left={menuLeft(1)}
      onClose={() => setOpenMenu(null)}
    />
    </>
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
    fontWeight: "700",
    marginTop: 2,
    letterSpacing: 0.3,
  },
  tabItem: {
    paddingTop: 4,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.25)",
  },
  menu: {
    position: "absolute",
    width: MENU_WIDTH,
    // Grow out of the bottom edge, towards the tab that opened it.
    transformOrigin: "bottom",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 4,
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 16,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  menuDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#F3F4F6",
  },
  menuItemSelected: {
    backgroundColor: "#E5F0FE",
  },
  menuItemPressed: {
    opacity: 0.7,
  },
  menuLabel: {
    marginLeft: 12,
    fontSize: 15,
    color: "#1F2937",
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
    backgroundColor: "#E5F0FE",
  },
});
