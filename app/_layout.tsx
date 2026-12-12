import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, StyleSheet, View } from "react-native";
import { Stack, router, useRouter, useSegments } from "expo-router";
import { QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAuthStore } from "../src/stores/authStore";
import { useConsentStore } from "../src/stores/consentStore";
import { ErrorBoundary } from "../src/components/ErrorBoundary";
import { AiConsentModal } from "../src/components/ai/AiConsentModal";
import { AnimatedSplash } from "../src/components/animation/AnimatedSplash";
import { IntroVideo, hasSeenIntroVideo } from "../src/components/animation/IntroVideo";
import { armIntro, isIntroPending } from "../src/components/animation/introState";
import { MAX_CONTENT_WIDTH } from "../src/theme/layout";
import { useRootTransition } from "../src/lib/transitions";
import "../global.css";
import "../src/lib/webAlert";

SplashScreen.preventAutoHideAsync();
// The JS intro (AnimatedSplash) starts pixel-identical to the native splash,
// so the native one only needs a very short fade when it hands over.
SplashScreen.setOptions({ duration: 150, fade: true });
// Once per cold start: later remounts of the root layout skip the intro.
armIntro();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
});

function AuthRedirect() {
  const { isAuthenticated, isLoading, user } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const seg = segments as string[];
    const inAuthGroup = seg[0] === "(auth)";
    const inPublicGroup = seg[0] === "(public)";
    const inOnboarding = seg[0] === "(candidate)" && seg[1] === "onboarding";
    const isCandidate = user?.user_type !== "employer";
    const needsOnboarding = isCandidate && !!user?.needs_onboarding;

    if (!isAuthenticated && !inAuthGroup && !inPublicGroup) {
      // Not logged in and not on auth/public screen -> go to welcome
      router.replace("/(auth)/welcome");
    } else if (isAuthenticated && inAuthGroup) {
      // Logged in but on auth screen -> go to appropriate destination
      if (user?.user_type === "employer") {
        router.replace("/(employer)/(tabs)");
      } else if (needsOnboarding) {
        router.replace("/(candidate)/onboarding");
      } else {
        router.replace("/(candidate)/(tabs)");
      }
    } else if (isAuthenticated && needsOnboarding && !inOnboarding && !inAuthGroup && !inPublicGroup) {
      // First-time candidate anywhere in the app -> finish onboarding first
      router.replace("/(candidate)/onboarding");
    }
  }, [isAuthenticated, isLoading, segments, user?.needs_onboarding, user?.user_type]);

  const rootTransition = useRootTransition();

  // A stack (not a bare Slot) so moving between the logged-out screens and
  // the app on login / logout fades instead of swapping instantly.
  return <Stack screenOptions={rootTransition} />;
}

/**
 * Shows the one-time AI consent sheet once the user is authenticated and we've
 * loaded their stored consent flag (App Store Guideline 5.1.2). Declining
 * dismisses it for the session — individual AI screens re-prompt via
 * AiConsentGuard, so consent is asked again right before any AI use.
 */
function AiConsentGate() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const aiConsented = useConsentStore((s) => s.aiConsented);
  const acceptAiConsent = useConsentStore((s) => s.acceptAiConsent);
  const [dismissed, setDismissed] = useState(false);

  const show = isAuthenticated && aiConsented === false && !dismissed;

  return (
    <AiConsentModal
      visible={show}
      onAccept={acceptAiConsent}
      onDecline={() => setDismissed(true)}
    />
  );
}

export default function RootLayout() {
  const loadStoredAuth = useAuthStore((s) => s.loadStoredAuth);
  const loadConsent = useConsentStore((s) => s.loadConsent);

  const [introVisible, setIntroVisible] = useState(isIntroPending);
  // Whether this mount owns the intro. If it does, AnimatedSplash hides the
  // native splash itself once its first frame is on screen.
  const playsIntro = useRef(introVisible).current;
  const handleIntroFinish = useCallback(() => setIntroVisible(false), []);

  // The intro film plays once per device, on the very first app open (after
  // the launch splash). null = still checking storage.
  const [showIntroVideo, setShowIntroVideo] = useState<boolean | null>(null);
  useEffect(() => {
    hasSeenIntroVideo().then((seen) => setShowIntroVideo(!seen));
  }, []);
  const handleIntroVideoFinish = useCallback(() => setShowIntroVideo(false), []);

  const [fontsLoaded] = useFonts({
    "Satoshi-Variable": require("../assets/fonts/Satoshi-Variable.ttf"),
    // Static weights used by src/lib/satoshiText.tsx (Android ignores the
    // variable font's weight axis).
    "Satoshi-Light": require("../assets/fonts/Satoshi-Light.ttf"),
    "Satoshi-Regular": require("../assets/fonts/Satoshi-Regular.ttf"),
    "Satoshi-Medium": require("../assets/fonts/Satoshi-Medium.ttf"),
    "Satoshi-SemiBold": require("../assets/fonts/Satoshi-SemiBold.ttf"),
    "Satoshi-Bold": require("../assets/fonts/Satoshi-Bold.ttf"),
    "Satoshi-ExtraBold": require("../assets/fonts/Satoshi-ExtraBold.ttf"),
    "Satoshi-Black": require("../assets/fonts/Satoshi-Black.ttf"),
  });

  useEffect(() => {
    loadStoredAuth();
    loadConsent();
  }, []);

  // Cached queries belong to whoever was signed in (saved/applied flags,
  // conversations…). Drop them when that changes — logout or a different
  // account — so the next user never briefly sees the previous one's data.
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const previousUserId = useRef(userId);
  useEffect(() => {
    if (previousUserId.current !== null && previousUserId.current !== userId) {
      queryClient.clear();
    }
    previousUserId.current = userId;
  }, [userId]);

  // React Native has no "window focus" — wire AppState into React Query's
  // focusManager so polling (chat, unread counts) pauses while the app is
  // backgrounded and data refetches when it returns to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (status) => {
      focusManager.setFocused(status === "active");
    });
    return () => sub.remove();
  }, []);

  // Navigate when the user taps a push notification (warm and cold start).
  useEffect(() => {
    // Push notifications don't exist in the web preview; the calls below throw there.
    if (Platform.OS === "web") return;
    const navigate = (response: Notifications.NotificationResponse) => {
      const { isAuthenticated, user } = useAuthStore.getState();
      // Cold-start taps can land before stored auth loads; skip rather than
      // bounce through the welcome screen.
      if (!isAuthenticated || user?.user_type === "admin") return;
      const data = (response.notification.request.content.data ?? {}) as Record<
        string,
        unknown
      >;
      const base =
        user?.user_type === "employer" ? "/(employer)" : "/(candidate)";
      if (data.conversation_id) {
        router.push(`${base}/chat/${data.conversation_id}` as never);
      } else {
        router.push(`${base}/notifications` as never);
      }
    };

    const sub = Notifications.addNotificationResponseReceivedListener(navigate);
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) navigate(response);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (fontsLoaded && !playsIntro) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, playsIntro]);

  if (!fontsLoaded) return null;

  return (
    <View style={styles.root}>
      <ErrorBoundary>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <SafeAreaProvider>
            <QueryClientProvider client={queryClient}>
              {/* On tablets the app runs in a centred column so forms, cards
                  and bottom bars don't stretch across the whole screen.
                  Phones are narrower than the cap, so nothing changes there. */}
              <View style={styles.column}>
                <AuthRedirect />
              </View>
              {/* Hold the consent sheet (a native Modal, which would sit above
                  the intro) until the launch intro and the intro film have finished. */}
              {!introVisible && showIntroVideo === false && <AiConsentGate />}
              {/* First app open only: the intro film, full screen over the app. */}
              {!introVisible && showIntroVideo && <IntroVideo onFinish={handleIntroVideoFinish} />}
            </QueryClientProvider>
          </SafeAreaProvider>
        </GestureHandlerRootView>
      </ErrorBoundary>
      {/* Outside the ErrorBoundary so a render error underneath can never
          leave the native splash stuck on screen. The app keeps rendering and
          loading data underneath while it plays. */}
      {introVisible && <AnimatedSplash onFinish={handleIntroFinish} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F6F8FB" },
  column: { flex: 1, width: "100%", maxWidth: MAX_CONTENT_WIDTH, alignSelf: "center" },
});
