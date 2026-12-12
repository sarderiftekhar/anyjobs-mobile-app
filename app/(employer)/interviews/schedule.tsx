import { View, Text, Alert } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { InterviewForm } from "./_form";
import { useScheduleInterview } from "../../../src/hooks/useInterviews";
import { ScreenHeader } from "../../../src/components/form";
import { colors } from "../../../src/theme/colors";

export default function ScheduleInterviewScreen() {
  const insets = useSafeAreaInsets();
  const { applicationId } = useLocalSearchParams<{ applicationId?: string }>();
  const applicationIdNum = applicationId ? parseInt(applicationId, 10) : undefined;

  const schedule = useScheduleInterview();

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title="Schedule Interview" />

      {!applicationIdNum ? (
        <View className="flex-1 items-center justify-center px-6">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-violet-light">
            <Ionicons name="alert-circle-outline" size={40} color={colors.violet.DEFAULT} />
          </View>
          <Text className="mt-3 text-center text-sm text-ink-muted">
            Open this screen from an applicant to schedule an interview.
          </Text>
        </View>
      ) : (
        <InterviewForm
          submitLabel="Schedule Interview"
          submitting={schedule.isPending}
          onSubmit={(values) => {
            schedule.mutate(
              { ...values, job_application_id: applicationIdNum },
              {
                onSuccess: () => {
                  Alert.alert("Scheduled", "Interview scheduled successfully.");
                  router.replace("/(employer)/interviews");
                },
                onError: (e: any) =>
                  Alert.alert(
                    "Error",
                    e?.response?.data?.message ??
                      "Failed to schedule interview. Please try again."
                  ),
              }
            );
          }}
        />
      )}
    </View>
  );
}
