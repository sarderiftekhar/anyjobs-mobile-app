import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { authApi } from "../../src/api/auth";
import { Button, Input } from "../../src/components/ui";
import { KEYBOARD_BEHAVIOR } from "../../src/lib/keyboard";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../../src/components/ui/GradientHero";
import { shadows } from "../../src/theme/shadows";
import { gradients } from "../../src/theme/colors";
import { RevealText } from "../../src/components/ui/RevealText";

const schema = z.object({
  email: z.string().email("Please enter a valid email"),
});

type ForgotForm = z.infer<typeof schema>;

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotForm>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: ForgotForm) => {
    setIsLoading(true);
    setError(null);
    try {
      await authApi.forgotPassword(data.email);
      setSent(true);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Failed to send reset link. Please try again."
      );
    } finally {
      setIsLoading(false);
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
          <TouchableOpacity
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/(auth)/welcome")
            }
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className={`${sent ? "" : "mb-8 "}h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20`}
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          {!sent && (
            <>
              <RevealText className="text-[32px] font-extrabold text-white" style={{ letterSpacing: -0.5 }} text="Forgot Password?" />
              <Text className="mt-2 text-base text-white/75">
                Enter your email and we'll send you a link to reset your password.
              </Text>
            </>
          )}
        </GradientHero>

        {/* Content card — overlaps the hero edge */}
        <View className="-mt-12 mx-4 rounded-3xl bg-surface px-5 pb-6 pt-2" style={shadows.cardHover}>
        {sent ? (
          <View className="items-center py-12">
            <LinearGradient
              colors={gradients.cta}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 16 }}
            >
              <Ionicons name="mail-outline" size={36} color="#FFFFFF" />
            </LinearGradient>
            <Text className="text-center text-2xl font-bold text-ink">
              Check Your Email
            </Text>
            <Text className="mt-2 text-center text-base text-ink-soft">
              We've sent a password reset link to your email address.
            </Text>
            <Button
              title="Back to Login"
              className="mt-8"
              onPress={() => router.replace("/(auth)/login")}
            />
          </View>
        ) : (
          <>
            {error && (
              <View className="mt-4 rounded-xl bg-danger/10 p-3.5">
                <Text className="text-sm text-danger">{error}</Text>
              </View>
            )}

            <View className="mt-5">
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

              <Button
                title="Send Reset Link"
                size="lg"
                loading={isLoading}
                onPress={handleSubmit(onSubmit)}
              />
            </View>
          </>
        )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
