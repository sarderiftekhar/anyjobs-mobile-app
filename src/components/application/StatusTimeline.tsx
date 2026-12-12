import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { StatusChange, ApplicationStatus } from "../../types/application";
import { format } from "date-fns";
import { LinearGradient } from "expo-linear-gradient";
import { gradients } from "../../theme/colors";
import { shadows } from "../../theme/shadows";

const STATUS_ORDER: ApplicationStatus[] = [
  "applied",
  "viewed",
  "shortlisted",
  "interviewed",
  "offered",
  "accepted",
];

const STATUS_LABELS: Record<string, string> = {
  applied: "Applied",
  viewed: "Application Viewed",
  shortlisted: "Shortlisted",
  interviewed: "Interview",
  offered: "Offer Made",
  accepted: "Accepted",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

interface StatusTimelineProps {
  history: StatusChange[];
  currentStatus: ApplicationStatus;
}

export function StatusTimeline({ history, currentStatus }: StatusTimelineProps) {
  const completedStatuses = history.map((h) => h.status);
  const isRejected = currentStatus === "rejected";
  const isWithdrawn = currentStatus === "withdrawn";

  return (
    <View className="pl-2">
      {STATUS_ORDER.map((status, index) => {
        const historyEntry = history.find((h) => h.status === status);
        const isCompleted = completedStatuses.includes(status);
        const isCurrent = status === currentStatus;
        const isLast = index === STATUS_ORDER.length - 1;

        return (
          <View key={status} className="flex-row">
            {/* Timeline dot + line */}
            <View className="mr-4 items-center" style={{ width: 28 }}>
              {isCompleted || isCurrent ? (
                <LinearGradient
                  colors={isCompleted ? ["#22C55E", "#22C55E"] : gradients.cta}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
                    isCurrent && !isCompleted ? shadows.brand : null,
                  ]}
                >
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={15} color="#FFFFFF" />
                  ) : (
                    <View className="h-2.5 w-2.5 rounded-full bg-white" />
                  )}
                </LinearGradient>
              ) : (
                <View className="h-7 w-7 items-center justify-center rounded-full border-2 border-border bg-white">
                  <View className="h-2 w-2 rounded-full bg-border-strong" />
                </View>
              )}
              {!isLast && (
                <View
                  className={`my-1 w-0.5 flex-1 rounded-full ${
                    isCompleted ? "bg-success" : "bg-border"
                  }`}
                  style={{ minHeight: 40 }}
                />
              )}
            </View>

            {/* Content */}
            <View className="flex-1 pb-6">
              <Text
                className={`text-[15px] ${
                  isCompleted || isCurrent
                    ? "font-bold text-ink"
                    : "font-semibold text-ink-muted"
                }`}
              >
                {STATUS_LABELS[status]}
              </Text>
              {historyEntry ? (
                <>
                  <Text className="mt-0.5 text-xs text-ink-muted">
                    {format(new Date(historyEntry.changed_at), "MMM d, yyyy · h:mm a")}
                  </Text>
                  {historyEntry.note && (
                    <Text className="mt-1 text-xs text-ink-muted">
                      {historyEntry.note}
                    </Text>
                  )}
                </>
              ) : (
                <Text className="mt-0.5 text-xs text-ink-muted">
                  {isCurrent ? "In progress..." : "Waiting..."}
                </Text>
              )}
            </View>
          </View>
        );
      })}

      {/* Rejected/Withdrawn node */}
      {(isRejected || isWithdrawn) && (
        <View className="flex-row">
          <View className="mr-4 items-center" style={{ width: 28 }}>
            <View className="h-7 w-7 items-center justify-center rounded-full bg-danger">
              <Ionicons name="close" size={15} color="#FFFFFF" />
            </View>
          </View>
          <View className="flex-1 pb-6">
            <Text className="text-[15px] font-bold text-danger">
              {isRejected ? "Rejected" : "Withdrawn"}
            </Text>
            {history.find((h) => h.status === currentStatus) && (
              <Text className="mt-0.5 text-xs text-ink-muted">
                {format(
                  new Date(
                    history.find((h) => h.status === currentStatus)!.changed_at
                  ),
                  "MMM d, yyyy · h:mm a"
                )}
              </Text>
            )}
          </View>
        </View>
      )}
    </View>
  );
}
