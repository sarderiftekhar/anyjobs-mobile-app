import { View, Text, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Card, Badge, EmptyState, LoadingSpinner } from "../../src/components/ui";
import { ScreenHeader } from "../../src/components/form";
import { useCourses } from "../../src/hooks/useCareer";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../src/theme/colors";

export default function CoursesScreen() {
  const insets = useSafeAreaInsets();
  const { data: courses, isLoading } = useCourses();

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Courses" />
      </View>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading courses..." />
      ) : !courses || courses.length === 0 ? (
        <EmptyState icon="school-outline" title="No courses yet" description="Check back soon for skills and career courses." />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}>
          {courses.map((c, i) => (
            <Card key={c.id} className="mb-4" variant="elevated" delay={i * 40}>
              <View className="flex-row items-start">
                <LinearGradient
                  colors={gradients.logo}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 46, height: 46, borderRadius: 15, alignItems: "center", justifyContent: "center", marginRight: 12 }}
                >
                  <Ionicons name="school" size={22} color="#FFFFFF" />
                </LinearGradient>
                <View className="flex-1">
                  <View className="flex-row items-start justify-between">
                    <Text className="flex-1 pr-2 text-base font-extrabold text-ink">{c.title}</Text>
                    <Badge text={c.level} variant="info" />
                  </View>
                  <Text className="mt-0.5 text-sm text-ink-muted">{c.provider}</Text>
                </View>
              </View>
              <View className="mt-3 flex-row flex-wrap gap-1.5">
                <View className="max-w-full flex-row items-center rounded-lg bg-primary/10 px-2.5 py-1">
                  <Ionicons name="pricetag" size={12} color={colors.primary.DEFAULT} />
                  <Text className="ml-1 shrink text-xs font-semibold text-primary" numberOfLines={1}>{c.category}</Text>
                </View>
                <View className="flex-row items-center rounded-lg bg-violet-light px-2.5 py-1">
                  <Ionicons name="time" size={12} color={colors.violet.DEFAULT} />
                  <Text className="ml-1 text-xs font-semibold text-violet">{c.duration}</Text>
                </View>
              </View>
            </Card>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
