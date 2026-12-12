import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "../../../src/stores/authStore";
import { useCompanyProfile, useUpdateCompanyProfile } from "../../../src/hooks/useEmployer";
import { Avatar, Card, Badge, Button, LoadingSpinner } from "../../../src/components/ui";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../../../src/components/ui/GradientHero";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";
import { colors, gradients } from "../../../src/theme/colors";

export default function EmployerProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuthStore();
  const { data: company, isLoading } = useCompanyProfile();
  const updateCompany = useUpdateCompanyProfile();
  useLightStatusBar();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingBottom: insets.bottom + 32,
      }}
    >
      <GradientHero style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 48 }}>
        <View className="flex-row items-center justify-end">
          <TouchableOpacity
            onPress={() => router.push("/(employer)/settings")}
            className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
          >
            <Ionicons name="settings-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Company header */}
        <View className="items-center">
          <View className="rounded-full border-4 border-white/25">
            <Avatar name={company?.name ?? user?.name} size="xl" uri={company?.logo_url} />
          </View>
          <Text className="mt-3 text-[22px] font-extrabold text-white" style={{ letterSpacing: -0.3 }}>
            {company?.name ?? user?.name}
          </Text>
          <Text className="text-sm text-white/75">
            {company?.industry ?? "Complete your company profile"}
          </Text>
          {company?.location && (
            <View className="mt-2 flex-row items-center rounded-full border border-white/15 bg-black/20 px-3 py-1">
              <Ionicons name="location" size={13} color="#FFFFFF" />
              <Text className="ml-1 text-xs font-semibold text-white">{company.location}</Text>
            </View>
          )}
        </View>
      </GradientHero>

      {/* Company info */}
      <Card className="-mt-8 mx-4" variant="elevated">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center"><LinearGradient colors={gradients.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", marginRight: 10 }}><Ionicons name="business" size={16} color="#FFFFFF" /></LinearGradient><Text className="text-base font-bold text-ink">Company Info</Text></View>
          <TouchableOpacity>
            <Ionicons name="create-outline" size={20} color={colors.primary.DEFAULT} />
          </TouchableOpacity>
        </View>
        {isLoading ? (
          <LoadingSpinner />
        ) : (
          <View className="mt-3 gap-2">
            {company?.description ? (
              <Text className="text-sm text-ink-muted">{company.description}</Text>
            ) : (
              <Text className="text-sm italic text-ink-muted">Add a company description</Text>
            )}
            <View className="mt-2 flex-row flex-wrap gap-2">
              {company?.size && (
                <View className="flex-row items-center rounded-lg bg-primary-light px-2.5 py-1.5">
                  <Ionicons name="people" size={13} color={colors.primary.DEFAULT} />
                  <Text className="ml-1 text-xs font-semibold text-primary">{company.size}</Text>
                </View>
              )}
              {company?.founded_year && (
                <View className="flex-row items-center rounded-lg bg-violet-light px-2.5 py-1.5">
                  <Ionicons name="calendar" size={13} color={colors.violet.DEFAULT} />
                  <Text className="ml-1 text-xs font-semibold text-violet">Founded {company.founded_year}</Text>
                </View>
              )}
              {company?.website && (
                <View className="flex-row items-center rounded-lg bg-background px-2.5 py-1.5">
                  <Ionicons name="globe" size={13} color={colors.primary.DEFAULT} />
                  <Text className="ml-1 text-xs font-semibold text-primary">{company.website}</Text>
                </View>
              )}
            </View>
          </View>
        )}
      </Card>

      {/* Benefits */}
      <Card className="mx-4 mt-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center"><LinearGradient colors={gradients.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", marginRight: 10 }}><Ionicons name="gift" size={16} color="#FFFFFF" /></LinearGradient><Text className="text-base font-bold text-ink">Benefits</Text></View>
          <TouchableOpacity>
            <Ionicons name="add-circle-outline" size={22} color={colors.primary.DEFAULT} />
          </TouchableOpacity>
        </View>
        {company?.benefits && company.benefits.length > 0 ? (
          <View className="mt-2 flex-row flex-wrap gap-1.5">
            {company.benefits.map((benefit) => (
              <Badge key={benefit} text={benefit} variant="success" />
            ))}
          </View>
        ) : (
          <Text className="mt-2 text-sm text-ink-muted">
            Add company benefits to attract candidates.
          </Text>
        )}
      </Card>

      {/* Values */}
      <Card className="mx-4 mt-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center"><LinearGradient colors={gradients.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", marginRight: 10 }}><Ionicons name="heart" size={16} color="#FFFFFF" /></LinearGradient><Text className="text-base font-bold text-ink">Company Values</Text></View>
          <TouchableOpacity>
            <Ionicons name="add-circle-outline" size={22} color={colors.primary.DEFAULT} />
          </TouchableOpacity>
        </View>
        {company?.values && company.values.length > 0 ? (
          <View className="mt-2 flex-row flex-wrap gap-1.5">
            {company.values.map((value) => (
              <Badge key={value} text={value} variant="primary" />
            ))}
          </View>
        ) : (
          <Text className="mt-2 text-sm text-ink-muted">
            Share what your company stands for.
          </Text>
        )}
      </Card>

      {/* Sign out */}
      <View className="mx-4 mt-8">
        <Button
          title="Sign Out"
          variant="outline"
          onPress={logout}
          icon={<Ionicons name="log-out-outline" size={18} color={colors.primary.DEFAULT} />}
        />
      </View>
    </ScrollView>
  );
}
