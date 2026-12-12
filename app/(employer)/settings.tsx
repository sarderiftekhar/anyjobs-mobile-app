import { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "../../src/stores/authStore";
import { Card, Button } from "../../src/components/ui";
import { config } from "../../src/constants/config";
import { openExternalUrl, openSupportEmail } from "../../src/lib/openExternal";
import { DeleteAccountModal } from "../../src/components/account/DeleteAccountModal";
import { ScreenHeader } from "../../src/components/form";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../src/theme/colors";

function SettingsRow({
  icon,
  title,
  onPress,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  onPress?: () => void;
  last?: boolean;
}) {
  return (
    <TouchableOpacity
      className={`flex-row items-center justify-between py-3 ${last ? "" : "border-b border-border"}`}
      style={{ minHeight: 52 }}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
    >
      <View className="flex-1 flex-row items-center">
        <LinearGradient
          colors={gradients.ctaSoft}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" }}
        >
          <Ionicons name={icon} size={18} color={colors.violet.DEFAULT} />
        </LinearGradient>
        <Text className="ml-3 text-base font-medium text-ink">{title}</Text>
      </View>
      {onPress ? (
        <View className="h-7 w-7 items-center justify-center rounded-full bg-background">
          <Ionicons name="chevron-forward" size={16} color={colors.ink.muted} />
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

export default function EmployerSettingsScreen() {
  const insets = useSafeAreaInsets();
  const logout = useAuthStore((s) => s.logout);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top,
        paddingBottom: insets.bottom + 32,
      }}
    >
      <ScreenHeader title="Settings" />

      <Text className="px-5 pb-2 pt-6 text-xs font-bold uppercase tracking-wider text-violet">
        Support & Legal
      </Text>
      <Card className="mx-4 py-1" variant="elevated">
        <SettingsRow
          icon="ban-outline"
          title="Blocked users"
          onPress={() => router.push("/(employer)/blocked-users")}
        />
        <SettingsRow
          icon="help-circle-outline"
          title="Contact Support"
          onPress={() => openSupportEmail(config.SUPPORT_EMAIL, "ContinentJobs app help")}
        />
        <SettingsRow
          icon="chatbox-outline"
          title="Send Feedback"
          onPress={() =>
            openSupportEmail(config.SUPPORT_EMAIL, "ContinentJobs app feedback")
          }
        />
        <SettingsRow
          icon="document-text-outline"
          title="Terms of Service"
          onPress={() => openExternalUrl(config.TERMS_URL)}
        />
        <SettingsRow
          icon="shield-outline"
          title="Privacy Policy"
          onPress={() => openExternalUrl(config.PRIVACY_POLICY_URL)}
          last
        />
      </Card>

      <View className="mx-4 mt-8">
        <Button title="Sign Out" variant="danger" onPress={logout} />
      </View>

      <TouchableOpacity
        className="mt-4 items-center py-2"
        style={{ minHeight: 44 }}
        onPress={() => setDeleteOpen(true)}
      >
        <Text className="text-sm font-semibold text-red-600">Delete Account</Text>
      </TouchableOpacity>

      <Text className="mt-4 text-center text-xs text-ink-muted">
        App Version {config.APP_VERSION}
      </Text>

      <DeleteAccountModal
        visible={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        description="This permanently deletes your account, company profile and job postings. This cannot be undone."
      />
    </ScrollView>
  );
}
