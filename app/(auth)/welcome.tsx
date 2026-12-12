import { useMemo, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  useWindowDimensions,
  TextInput,
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import Animated from "react-native-reanimated";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../../src/components/ui/GradientHero";
import { Ionicons } from "@expo/vector-icons";
import { OrbitHalo, type OrbitItem } from "../../src/components/ui";
import { PressableScale } from "../../src/components/animation/PressableScale";
import { enterUp } from "../../src/components/animation/entrance";
import { colors, gradients } from "../../src/theme/colors";
import { shadows } from "../../src/theme/shadows";
import { config } from "../../src/constants/config";
import { openExternalUrl } from "../../src/lib/openExternal";
import { KEYBOARD_BEHAVIOR } from "../../src/lib/keyboard";
import { RevealText } from "../../src/components/ui/RevealText";
import { GlassBubble } from "../../src/components/ui/GlassBubble";
import { MorphPill } from "../../src/components/ui/MorphPill";

const LOGO_ASPECT = 509 / 296; // assets/continentjobs-logo.png

// Same orbit icons as OrbitHalo's default set, tinted to read on the gradient.
const ORBIT_ICON_NAMES: OrbitItem["icon"][] = [
  "code-slash-outline",
  "color-palette-outline",
  "megaphone-outline",
  "medkit-outline",
  "cash-outline",
  "restaurant-outline",
  "construct-outline",
  "school-outline",
  "cart-outline",
  "car-outline",
  "airplane-outline",
  "camera-outline",
  "musical-notes-outline",
  "briefcase-outline",
];
const ORBIT_ITEMS: OrbitItem[] = ORBIT_ICON_NAMES.map((icon) => ({
  icon,
  color: "#FFFFFF",
  bg: "rgba(255,255,255,0.14)",
}));

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [query, setQuery] = useState("");
  // On a cold start this screen mounts under the launch intro; enterUp waits
  // for the intro to lift so the cascade is actually seen.
  const [enterHeader, enterSearch, enterCtas] = useMemo(
    () => [enterUp(60), enterUp(140), enterUp(220)],
    []
  );

  const submitSearch = () => {
    Keyboard.dismiss();
    const q = query.trim();
    router.push(q ? `/(public)/jobs?q=${encodeURIComponent(q)}` : "/(public)/jobs");
  };

  // Halo radius scales with viewport (width and height) so icons don't clip and
  // the heading + search + CTAs still fit below it on short phones.
  const haloRadius = Math.min(140, screenWidth * 0.33, screenHeight * 0.16);
  const iconSize = Math.min(40, haloRadius * 0.3);
  const haloBox = haloRadius * 2 + iconSize * 1.4;
  // White disc stays inside the orbit ring, leaving a gap so the icons show.
  const discSize = haloRadius * 2 - iconSize - 44;
  // Logo fills most of the disc without its corners touching the edge.
  const logoWidth = discSize * 0.76;

  return (
    <View className="flex-1" style={{ paddingTop: insets.top, backgroundColor: colors.brand.navy }}>
      <StatusBar style="light" />

      {/* Full-screen navy → blue → violet backdrop with glow shapes */}
      <GradientHero radius={0} style={StyleSheet.absoluteFillObject} />

      {/* Scrolls only when it has to (keyboard open, large text, short
          screen); otherwise the layout is unchanged. */}
      <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
      {/* Hero — logo centred inside the orbit halo, heading + search below */}
      <View className="flex-1 items-center justify-center px-6">
        <Animated.View
          entering={enterHeader}
          style={[s.haloWrap, { width: haloBox, height: haloBox }]}
        >
          <View style={{ position: "absolute" }}>
            <OrbitHalo radius={haloRadius} iconSize={iconSize} items={ORBIT_ITEMS} />
          </View>
          {/* Logo sits inside an embossed glass bubble; the bubble's bright
              centre keeps the brand colours crisp. */}
          <View style={s.logoDisc}>
            <GlassBubble size={discSize}>
              <Image
                source={require("../../assets/continentjobs-logo.png")}
                style={{ width: logoWidth, height: logoWidth / LOGO_ASPECT }}
                resizeMode="contain"
              />
            </GlassBubble>
          </View>
        </Animated.View>

        <Animated.View entering={enterSearch} style={s.searchBlock}>
          <RevealText
            className="text-center text-[26px] font-extrabold text-white"
            style={{ letterSpacing: -0.4 }}
            align="center"
            delay={420}
            parts={[{ text: "Find your" }, { text: "dream job", style: { color: colors.violet.soft } }]}
          />

          <View style={s.searchCard}>
            <View style={s.searchWrap}>
              <Ionicons name="search-outline" size={18} color={colors.ink.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={submitSearch}
                returnKeyType="search"
                placeholder="Search jobs, companies…"
                placeholderTextColor={colors.ink.muted}
                style={s.searchInput}
              />
              <PressableScale
                onPress={submitSearch}
                activeOpacity={0.85}
                scaleTo={0.9}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Search jobs"
              >
                <LinearGradient
                  colors={gradients.cta}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={s.searchBtn}
                >
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                </LinearGradient>
              </PressableScale>
            </View>
            <PressableScale onPress={submitSearch} hitSlop={6} activeOpacity={0.6} accessibilityRole="link">
              <Text className="mt-3 text-center text-xs font-semibold text-white/90">
                Browse all jobs without signing up →
              </Text>
            </PressableScale>
          </View>
        </Animated.View>
      </View>

      {/* CTAs */}
      <Animated.View
        entering={enterCtas}
        style={{ paddingBottom: insets.bottom + 20, paddingHorizontal: 24 }}
      >
        <View style={s.ctaInner}>
          {/* White primary CTA reads strongest on the gradient */}
          <MorphPill height={52} color="#FFFFFF" fill delay={700} style={{ marginBottom: 10 }}>
          <PressableScale
            onPress={() => router.push("/(auth)/register")}
            activeOpacity={0.9}
            accessibilityRole="button"
            style={[s.ctaPrimary, shadows.cardHover]}
          >
            <Text style={s.ctaPrimaryText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.primary.DEFAULT} />
          </PressableScale>
          </MorphPill>
          <PressableScale
            onPress={() => router.push("/(auth)/login")}
            activeOpacity={0.85}
            accessibilityRole="button"
            style={s.ctaGlass}
          >
            <Text style={s.ctaGlassText}>I already have an account</Text>
          </PressableScale>
          <Text className="mt-4 text-center text-[11px] text-white/70">
            By continuing, you agree to our{" "}
            <Text
              className="font-semibold text-white underline"
              onPress={() => openExternalUrl(config.TERMS_URL)}
              suppressHighlighting
            >
              Terms
            </Text>{" "}
            and{" "}
            <Text
              className="font-semibold text-white underline"
              onPress={() => openExternalUrl(config.PRIVACY_POLICY_URL)}
              suppressHighlighting
            >
              Privacy Policy
            </Text>
            .
          </Text>
        </View>
      </Animated.View>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  ctaPrimary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 52,
    borderRadius: 9999,
    backgroundColor: "#FFFFFF",
  },
  ctaPrimaryText: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.primary.DEFAULT,
  },
  ctaGlass: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
    borderRadius: 9999,
    backgroundColor: "rgba(0,0,0,0.2)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  ctaGlassText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  logoDisc: {
    alignItems: "center",
    justifyContent: "center",
  },
  haloWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  searchBlock: {
    width: "100%",
    maxWidth: 300,
    alignItems: "center",
    marginTop: 8,
  },
  searchCard: {
    width: "100%",
    marginTop: 14,
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    padding: 8,
    shadowColor: colors.brand.navyDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 5,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 9999,
    paddingLeft: 14,
    paddingRight: 4,
    paddingVertical: 4,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: colors.ink.DEFAULT,
    paddingVertical: 8,
  },
  searchBtn: {
    width: 36,
    height: 36,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaInner: {
    width: "100%",
    maxWidth: 340,
    alignSelf: "center",
  },
});
