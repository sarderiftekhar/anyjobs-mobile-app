import { useEffect } from "react";
import { Stack, useRouter } from "expo-router";
import { useAuthStore } from "../../src/stores/authStore";
import { MODAL_TRANSITION, STACK_TRANSITION } from "../../src/lib/transitions";
import { liquidScreenLayout } from "../../src/components/animation/LiquidReveal";

export default function CandidateLayout() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuthStore();

  // Role guard — mirror of the employer/admin layouts.
  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/(auth)/welcome");
    } else if (user?.user_type === "employer") {
      router.replace("/(employer)/(tabs)");
    } else if (user?.user_type === "admin") {
      router.replace("/(admin)/(tabs)");
    }
  }, [user?.user_type, isAuthenticated, isLoading]);

  return (
    <Stack
      screenLayout={liquidScreenLayout}
      screenOptions={{
        headerShown: false,
        ...STACK_TRANSITION,
        contentStyle: { backgroundColor: "#FFFFFF" },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ animation: "none" }} />
      <Stack.Screen name="job/[id]" />
      <Stack.Screen
        name="apply/[jobId]"
        options={MODAL_TRANSITION}
      />
      <Stack.Screen name="chat/[conversationId]" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="settings" />
      <Stack.Screen
        name="onboarding"
        options={{ animation: "fade", gestureEnabled: false }}
      />
      <Stack.Screen
        name="cover-letter-ai"
        options={MODAL_TRANSITION}
      />
    </Stack>
  );
}
