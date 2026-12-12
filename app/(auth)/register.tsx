import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Alert,
} from "react-native";
import Animated from "react-native-reanimated";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuthStore } from "../../src/stores/authStore";
import { Button, Input } from "../../src/components/ui";
import { PressableScale } from "../../src/components/animation/PressableScale";
import { enterFade, enterUp } from "../../src/components/animation/entrance";
import { config } from "../../src/constants/config";
import { openExternalUrl } from "../../src/lib/openExternal";
import {
  signInWithGoogle,
  isGoogleSignInAvailable,
} from "../../src/lib/googleSignIn";
import { KEYBOARD_BEHAVIOR } from "../../src/lib/keyboard";
import { StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../../src/components/ui/GradientHero";
import { shadows } from "../../src/theme/shadows";
import { colors, gradients } from "../../src/theme/colors";
import { RevealText } from "../../src/components/ui/RevealText";

const registerSchema = z
  .object({
    first_name: z.string().min(1, "First name is required"),
    last_name: z.string().min(1, "Last name is required"),
    email: z.string().email("Please enter a valid email"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    password_confirmation: z.string(),
    user_type: z.enum(["candidate", "employer"]),
    terms: z.literal(true, { message: "You must accept the terms" }),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords don't match",
    path: ["password_confirmation"],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const { register, googleLogin, isLoading, error, clearError } = useAuthStore();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [enterHeader, enterToggle, enterForm, enterAlt, enterFooter] = useMemo(
    () => [enterUp(0), enterUp(60), enterUp(110), enterUp(170), enterUp(220)],
    []
  );

  // Clear any stale error (e.g. a failed login) when this screen mounts
  useEffect(() => {
    clearError();
  }, [clearError]);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      password_confirmation: "",
      user_type: "candidate",
      terms: false as unknown as true,
    },
  });

  const userType = watch("user_type");

  const onSubmit = async (data: RegisterForm) => {
    clearError();
    try {
      await register({
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        password: data.password,
        password_confirmation: data.password_confirmation,
        user_type: data.user_type,
      });
    } catch {
      // Error shown from store
    }
  };

  const handleGoogleSignUp = async () => {
    // Google sign-up still creates an account — the same terms consent
    // applies as for the email form.
    if (!watch("terms")) {
      Alert.alert(
        "Terms required",
        "Please accept the Terms of Service & Privacy Policy first.",
      );
      return;
    }
    clearError();
    setGoogleLoading(true);
    try {
      const idToken = await signInWithGoogle();
      if (idToken) {
        // Navigation happens automatically via root layout auth check
        await googleLogin(idToken, userType);
      }
    } catch (err: any) {
      if (!useAuthStore.getState().error) {
        Alert.alert(
          "Google sign-up failed",
          err?.message ?? "Please try again.",
        );
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={KEYBOARD_BEHAVIOR}
    >
      <StatusBar style="light" />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: insets.bottom + 32,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Gradient hero: back + heading */}
        <GradientHero style={{ paddingTop: insets.top + 16, paddingHorizontal: 24, paddingBottom: 72 }}>
          <PressableScale
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/(auth)/welcome")
            }
            className="mb-6 h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </PressableScale>

          <Animated.View entering={enterHeader}>
            <RevealText className="text-[32px] font-extrabold text-white" style={{ letterSpacing: -0.5 }} text="Create Account" />
            <Text className="mt-1 text-base text-white/75">
              Join ContinentJobs today
            </Text>
          </Animated.View>
        </GradientHero>

        {/* Form card — overlaps the hero edge */}
        <View className="-mt-12 mx-4 rounded-3xl bg-surface px-5 pb-6 pt-2" style={shadows.cardHover}>
        {/* Error message */}
        {error && (
          <Animated.View entering={enterFade(0, 200)}>
            <View className="mt-4 rounded-xl bg-danger/10 p-3.5">
              <Text className="text-sm text-danger">{error}</Text>
            </View>
          </Animated.View>
        )}

        {/* User type toggle */}
        <Animated.View entering={enterToggle}>
        <View className="mt-5 flex-row rounded-full border border-border bg-background p-1">
          <PressableScale
            className="flex-1 items-center overflow-hidden rounded-full py-2.5"
            onPress={() => setValue("user_type", "candidate")}
            accessibilityRole="button"
            accessibilityState={{ selected: userType === "candidate" }}
          >
            {userType === "candidate" && (
              <LinearGradient
                pointerEvents="none"
                colors={gradients.cta}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFillObject}
              />
            )}
            <Text
              className={`font-semibold ${
                userType === "candidate" ? "text-white" : "text-ink-muted"
              }`}
            >
              Candidate
            </Text>
          </PressableScale>
          <PressableScale
            className="flex-1 items-center overflow-hidden rounded-full py-2.5"
            onPress={() => setValue("user_type", "employer")}
            accessibilityRole="button"
            accessibilityState={{ selected: userType === "employer" }}
          >
            {userType === "employer" && (
              <LinearGradient
                pointerEvents="none"
                colors={gradients.cta}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFillObject}
              />
            )}
            <Text
              className={`font-semibold ${
                userType === "employer" ? "text-white" : "text-ink-muted"
              }`}
            >
              Employer
            </Text>
          </PressableScale>
        </View>
        </Animated.View>

        {/* Form */}
        <Animated.View entering={enterForm}>
        <View className="mt-6">
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Controller
                control={control}
                name="first_name"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="First Name"
                    placeholder="First"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.first_name?.message}
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Controller
                control={control}
                name="last_name"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Last Name"
                    placeholder="Last"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.last_name?.message}
                  />
                )}
              />
            </View>
          </View>

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Email address"
                icon="mail-outline"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoComplete="email"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Password"
                icon="lock-closed-outline"
                placeholder="Min 8 characters"
                isPassword
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.password?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password_confirmation"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Confirm Password"
                icon="lock-closed-outline"
                placeholder="Re-enter password"
                isPassword
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.password_confirmation?.message}
              />
            )}
          />

          {/* Terms checkbox */}
          <Controller
            control={control}
            name="terms"
            render={({ field: { onChange, value } }) => (
              <PressableScale
                className="mb-6 flex-row items-start"
                onPress={() => onChange(!value)}
                scaleTo={0.98}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !!value }}
              >
                <Ionicons
                  name={value ? "checkbox" : "square-outline"}
                  size={22}
                  color={value ? "#0064EC" : "#6B7F94"}
                />
                <Text className="ml-2 flex-1 text-sm text-ink-soft">
                  I agree to the{" "}
                  <Text
                    className="font-semibold text-primary"
                    onPress={() => openExternalUrl(config.TERMS_URL)}
                    suppressHighlighting
                  >
                    Terms of Service
                  </Text>{" "}
                  &{" "}
                  <Text
                    className="font-semibold text-primary"
                    onPress={() => openExternalUrl(config.PRIVACY_POLICY_URL)}
                    suppressHighlighting
                  >
                    Privacy Policy
                  </Text>
                </Text>
              </PressableScale>
            )}
          />
          {errors.terms && (
            <Text className="-mt-4 mb-4 text-xs text-danger">
              {errors.terms.message}
            </Text>
          )}

          <Button
            title="Create Account"
            size="lg"
            loading={isLoading}
            onPress={handleSubmit(onSubmit)}
          />
        </View>
        </Animated.View>

        {/* Google — hidden when the native module isn't in this build */}
        {isGoogleSignInAvailable && (
          <Animated.View entering={enterAlt}>
            <View className="my-6 flex-row items-center">
              <View className="flex-1 border-b border-border" />
              <Text className="mx-4 text-sm text-ink-muted">or</Text>
              <View className="flex-1 border-b border-border" />
            </View>

            <Button
              title="Sign up with Google"
              variant="outline"
              size="lg"
              loading={googleLoading}
              icon={<Ionicons name="logo-google" size={20} color={colors.primary.DEFAULT} />}
              onPress={handleGoogleSignUp}
            />
          </Animated.View>
        )}

        </View>

        {/* Login link */}
        <Animated.View entering={enterFooter}>
        <View className="mt-8 flex-row items-center justify-center">
          <Text className="text-sm text-ink-soft">
            Already have an account?{" "}
          </Text>
          <PressableScale
            onPress={() => router.replace("/(auth)/login")}
            activeOpacity={0.6}
            accessibilityRole="link"
          >
            <Text className="text-sm font-bold text-primary">Sign In</Text>
          </PressableScale>
        </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
