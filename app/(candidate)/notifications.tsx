import { View, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState } from "../../src/components/ui";
import { ScreenHeader } from "../../src/components/form";

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader
        title="Notifications"
        right={
          <TouchableOpacity
            className="rounded-full border border-white/15 bg-black/20 px-3.5 py-2"
            accessibilityRole="button"
          >
            <Text className="text-sm font-semibold text-white">Mark All</Text>
          </TouchableOpacity>
        }
      />
      <EmptyState
        icon="notifications-outline"
        title="No Notifications"
        description="You're all caught up! Notifications will appear here."
      />
    </View>
  );
}
