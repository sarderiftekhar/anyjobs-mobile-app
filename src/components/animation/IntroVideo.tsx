import { useCallback, useEffect, useRef } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { storage } from "../../lib/storage";

const INTRO = require("../../../assets/video/intro.mp4");
const SEEN_KEY = "intro_video_seen";
/** Safety net: close even if the player never reports the end (the film is 15 s). */
const MAX_MS = 18000;

/** Whether the first-launch intro video has already been shown on this device. */
export async function hasSeenIntroVideo(): Promise<boolean> {
  try {
    return (await storage.get(SEEN_KEY)) === "1";
  } catch {
    // Storage unavailable: don't risk showing it on every launch.
    return true;
  }
}

/**
 * The ContinentJobs intro film, full screen, shown once on the first app open
 * on a device (after the launch splash). It closes by itself when the film
 * ends, or with the Skip button; either way it is remembered and never shown
 * on this device again. A playback error closes it straight away.
 */
export function IntroVideo({ onFinish }: { onFinish: () => void }) {
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(1);
  const closing = useRef(false);

  const player = useVideoPlayer(INTRO, (p) => {
    p.loop = false;
    // Browsers block autoplay with sound; the web preview plays it muted.
    p.muted = Platform.OS === "web";
    p.play();
  });

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    storage.set(SEEN_KEY, "1").catch(() => {});
    try {
      player.pause();
    } catch {
      // already released
    }
    opacity.value = withTiming(0, { duration: 350 }, (done) => {
      if (done) runOnJS(onFinish)();
    });
  }, [onFinish, opacity, player]);

  useEventListener(player, "playToEnd", close);
  useEventListener(player, "statusChange", ({ status }) => {
    if (status === "error") close();
    // On web the first play() can come before the file has loaded; start it once it's ready.
    else if (status === "readyToPlay" && !closing.current && !player.playing) player.play();
  });

  useEffect(() => {
    const t = setTimeout(close, MAX_MS);
    return () => clearTimeout(t);
  }, [close]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.root, fade]}>
      <StatusBar hidden />
      <VideoView
        player={player}
        style={s.video}
        contentFit="cover"
        nativeControls={false}
        allowsFullscreen={false}
        allowsPictureInPicture={false}
      />
      <View style={[s.skipWrap, { top: insets.top + 12 }]}>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Skip intro"
          hitSlop={12}
          style={({ pressed }) => [s.skip, pressed && { opacity: 0.7 }]}
        >
          <Text style={s.skipText}>Skip</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { backgroundColor: "#040A1A", zIndex: 1000, elevation: 1000 },
  // Explicit size: on web a <video> keeps its own width with only left/right set.
  video: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  skipWrap: { position: "absolute", right: 16 },
  skip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  skipText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
});
