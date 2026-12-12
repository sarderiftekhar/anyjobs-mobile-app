import { Stack } from "expo-router";
import { liquidScreenLayout } from "../../src/components/animation/LiquidReveal";

export default function AuthLayout() {
  return (
    <Stack
      // Only adds the web entrance here: auth screens fade up natively, so
      // the liquid reveal (sideways screens only) never applies.
      screenLayout={liquidScreenLayout}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#FFFFFF" },
        animation: "fade_from_bottom",
        animationDuration: 250,
      }}
    />
  );
}
