import { View, Text, StyleSheet, Pressable } from "react-native";
import { Link, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GradientHero } from "../src/components/ui/GradientHero";
import { Ionicons } from "@expo/vector-icons";
import { gradients } from "../src/theme/colors";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Not Found" }} />
      <StatusBar style="light" />
      <View className="flex-1 items-center justify-center p-8">
        <GradientHero radius={0} style={StyleSheet.absoluteFillObject} />

        <View className="mb-6 h-24 w-24 items-center justify-center rounded-full border border-white/15 bg-black/20">
          <Ionicons name="compass-outline" size={44} color="#FFFFFF" />
        </View>
        <Text className="text-2xl font-extrabold text-white">
          Page Not Found
        </Text>
        <Link href="/(auth)/welcome" asChild>
          <Pressable className="mt-6 rounded-full bg-white px-6 py-3" accessibilityRole="link">
            <Text className="text-base font-bold text-primary">Go Home</Text>
          </Pressable>
        </Link>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  glow: { position: "absolute", borderRadius: 9999 },
});
