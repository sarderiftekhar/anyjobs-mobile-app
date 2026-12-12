import { useEffect } from "react";
import { Stack, useRouter } from "expo-router";
import { useAuthStore } from "../../src/stores/authStore";
import { MODAL_TRANSITION, STACK_TRANSITION } from "../../src/lib/transitions";
import { liquidScreenLayout } from "../../src/components/animation/LiquidReveal";

export default function EmployerLayout() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuthStore();

  // Role guard — a candidate/admin deep-linked here would otherwise see
  // employer UI (API calls still fail server-side, but the shell renders).
  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/(auth)/welcome");
    } else if (user?.user_type === "admin") {
      router.replace("/(admin)/(tabs)");
    } else if (user?.user_type !== "employer") {
      router.replace("/(candidate)/(tabs)");
    }
  }, [user?.user_type, isAuthenticated, isLoading]);

  return (
    <Stack screenLayout={liquidScreenLayout} screenOptions={{ headerShown: false, ...STACK_TRANSITION }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="job/create" options={MODAL_TRANSITION} />
      <Stack.Screen name="applicant/[id]" />
      <Stack.Screen name="chat/[conversationId]" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="settings" />
    </Stack>
  );
}
