import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, type LayoutChangeEvent } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SavedView } from "../../../src/components/myjobs/SavedView";
import { AppliedView } from "../../../src/components/myjobs/AppliedView";
import { InterviewsView } from "../../../src/components/myjobs/InterviewsView";
import { ActivityView } from "../../../src/components/myjobs/ActivityView";
import { GradientHero } from "../../../src/components/ui/GradientHero";
import { colors } from "../../../src/theme/colors";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";
import { RevealText } from "../../../src/components/ui/RevealText";

const SEGMENTS = [
  { key: "saved", label: "Saved", icon: "heart-outline", iconActive: "heart" },
  { key: "applied", label: "Applied", icon: "document-text-outline", iconActive: "document-text" },
  { key: "interviews", label: "Interviews", icon: "calendar-outline", iconActive: "calendar" },
  { key: "activity", label: "Activity", icon: "pulse-outline", iconActive: "pulse" },
] as const;

/** Inner padding of the switcher track, on every side. */
const TRACK_PAD = 4;

type SegmentKey = (typeof SEGMENTS)[number]["key"];

const isSegment = (v: unknown): v is SegmentKey =>
  SEGMENTS.some((s) => s.key === v);

const PILL_SPRING = {
  damping: 20,
  stiffness: 260,
  mass: 0.8,
  reduceMotion: ReduceMotion.System,
} as const;

/**
 * My Jobs tab: the whole application funnel in one place. Saved, Applied,
 * Interviews and Activity sit behind a switcher at the top. Other screens can
 * open a given part with `?view=applied` (etc.).
 */
export default function MyJobsScreen() {
  const insets = useSafeAreaInsets();
  useLightStatusBar();
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<SegmentKey>(isSegment(params.view) ? params.view : "saved");

  // Follow `?view=` when another screen sends the user here.
  useEffect(() => {
    if (isSegment(params.view)) setView(params.view);
  }, [params.view]);

  // Sliding highlight behind the selected segment.
  const [trackWidth, setTrackWidth] = useState(0);
  const segWidth = trackWidth / SEGMENTS.length;
  const index = SEGMENTS.findIndex((s) => s.key === view);
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withSpring(index * segWidth, PILL_SPRING);
  }, [index, segWidth, x]);
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  const onTrackLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width - TRACK_PAD * 2;
    setTrackWidth(w);
    x.value = index * (w / SEGMENTS.length);
  };

  return (
    <View className="flex-1 bg-background">
      <GradientHero style={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 20 }}>
        <RevealText
          className="text-[28px] font-extrabold text-white"
          style={{ letterSpacing: -0.4 }}
          text="My Jobs"
        />

        <View style={sw.track} onLayout={onTrackLayout} accessibilityRole="tablist">
          {/* Sliding white pill behind the selected option. Plain styles (not
              classes) so it always draws, on web too. */}
          {trackWidth > 0 && (
            <Animated.View pointerEvents="none" style={[sw.pill, { width: segWidth }, pillStyle]} />
          )}
          {SEGMENTS.map((s) => {
            const selected = s.key === view;
            const tint = selected ? colors.primary.DEFAULT : "rgba(255,255,255,0.85)";
            return (
              <Pressable
                key={s.key}
                style={sw.segment}
                onPress={() => setView(s.key)}
                accessibilityRole="tab"
                accessibilityLabel={s.label}
                accessibilityState={{ selected }}
              >
                <Ionicons name={selected ? s.iconActive : s.icon} size={18} color={tint} />
                <Text
                  style={[sw.label, { color: tint }, selected && sw.labelSelected]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </GradientHero>

      <View className="flex-1 pt-2">
        {view === "saved" && <SavedView />}
        {view === "applied" && <AppliedView />}
        {view === "interviews" && <InterviewsView />}
        {view === "activity" && <ActivityView />}
      </View>
    </View>
  );
}

const sw = StyleSheet.create({
  track: {
    flexDirection: "row",
    marginTop: 16,
    padding: TRACK_PAD,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.2)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  pill: {
    position: "absolute",
    top: TRACK_PAD,
    bottom: TRACK_PAD,
    left: TRACK_PAD,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    shadowColor: "#0B1B4D",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 2,
  },
  label: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: "600",
  },
  labelSelected: {
    fontWeight: "700",
  },
});
