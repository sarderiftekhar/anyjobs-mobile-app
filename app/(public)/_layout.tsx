import { Stack } from "expo-router";
import { liquidScreenLayout } from "../../src/components/animation/LiquidReveal";

export default function PublicLayout() {
  return (
    <Stack
      screenLayout={liquidScreenLayout}
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        animationDuration: 250,
        contentStyle: { backgroundColor: "#FFFFFF" },
      }}
    >
      <Stack.Screen name="jobs" />
      <Stack.Screen name="job/[id]" />
    </Stack>
  );
}
