import { View, Text, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Badge, EmptyState, LoadingSpinner, SectionCard, BulletList } from "../../src/components/ui";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../src/theme/colors";
import { shadows } from "../../src/theme/shadows";
import { ScreenHeader } from "../../src/components/form";
import { useCareerPath } from "../../src/hooks/useCareer";
import { AiConsentGuard } from "../../src/components/ai/AiConsentGuard";
import { isUpgradeRequired, planLimitMessage } from "../../src/lib/apiErrors";

export default function CareerPathScreenGuarded() {
  return (
    <AiConsentGuard>
      <CareerPathScreen />
    </AiConsentGuard>
  );
}

function CareerPathScreen() {
  const insets = useSafeAreaInsets();
  const { data, isLoading, isError, error } = useCareerPath();

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Career Path" />
      </View>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Mapping your path..." />
      ) : isUpgradeRequired(error) ? (
        <EmptyState icon="lock-closed-outline" title="Not included in your plan" description={planLimitMessage(error)} />
      ) : isError || !data ? (
        <EmptyState icon="trending-up-outline" title="Career path unavailable" description="Add your role and experience to your profile to see suggestions." />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}>
          <LinearGradient
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[{ borderRadius: 24, padding: 20, overflow: "hidden" }, shadows.brand]}
          >
            <View pointerEvents="none" style={{ position: "absolute", width: 180, height: 180, borderRadius: 90, top: -70, right: -50, backgroundColor: "rgba(255,255,255,0.12)" }} />
            <View className="flex-row items-center">
              <View className="mr-3 h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/15">
                <Ionicons name="flag" size={20} color="#FFFFFF" />
              </View>
              <Text className="text-sm font-semibold text-white/80">Current stage</Text>
            </View>
            <Text className="mt-3 text-[28px] font-extrabold text-white" style={{ letterSpacing: -0.4 }}>{data.stage}</Text>
            {data.current_title ? (
              <Text className="mt-1 text-sm text-white/80">
                {data.current_title} · {data.years_experience} yr{data.years_experience === 1 ? "" : "s"}
              </Text>
            ) : null}
          </LinearGradient>

          {data.suggested_next_roles?.length > 0 && (
            <SectionCard title="Where you could go next" icon="git-branch-outline" delay={60}>
              {data.suggested_next_roles.map((role, i) => (
                <View key={i} className="mb-2 flex-row items-center rounded-2xl bg-background px-3 py-3">
                  <View className="h-7 w-7 items-center justify-center rounded-full bg-violet-light">
                    <Text className="text-xs font-extrabold text-violet">{i + 1}</Text>
                  </View>
                  <Text className="ml-3 flex-1 text-sm font-semibold text-ink">{role}</Text>
                  <Ionicons name="arrow-forward" size={16} color={colors.primary.DEFAULT} />
                </View>
              ))}
            </SectionCard>
          )}

          {data.recommended_skills?.length > 0 && (
            <SectionCard title="Skills to grow" icon="barbell-outline" delay={120}>
              <View className="flex-row flex-wrap">
                {data.recommended_skills.map((s, i) => (
                  <View key={`${s}-${i}`} className="mb-2 mr-2">
                    <Badge text={s} variant="primary" size="md" />
                  </View>
                ))}
              </View>
            </SectionCard>
          )}

          {data.tips?.length > 0 && (
            <SectionCard title="Tips" icon="bulb-outline" delay={180}>
              <BulletList items={data.tips} />
            </SectionCard>
          )}
        </ScrollView>
      )}
    </View>
  );
}
