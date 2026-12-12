import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Card, Badge, Button } from "../../../src/components/ui";
import { aiApi } from "../../../src/api/ai";
import { useConsentStore } from "../../../src/stores/consentStore";
import { AiConsentModal } from "../../../src/components/ai/AiConsentModal";
import type { JobTemplate } from "../../../src/types/ai";
import { ScreenHeader } from "../../../src/components/form";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";

// Built-in fallback templates — shown if backend has no templates endpoint yet.
// Keeps the screen useful even before the server feature ships.
const FALLBACK_TEMPLATES: JobTemplate[] = [
  {
    id: "fb-1",
    title: "Senior Frontend Engineer",
    description:
      "We are looking for a Senior Frontend Engineer to lead development of our web products using React and TypeScript.",
    category: "Engineering",
    skills: ["React", "TypeScript", "Next.js", "CSS"],
    requirements: [
      "5+ years of frontend experience",
      "Strong React/TypeScript skills",
      "Experience shipping production web apps",
    ],
    benefits: ["Remote", "Stock options", "Learning budget"],
    experience_level: "Senior",
    work_arrangement: "remote",
    job_type: ["full-time"],
  },
  {
    id: "fb-2",
    title: "Product Designer",
    description:
      "Join our design team to craft intuitive user experiences across web and mobile.",
    category: "Design",
    skills: ["Figma", "User Research", "Prototyping"],
    requirements: [
      "3+ years of product design",
      "Strong portfolio",
      "Experience with design systems",
    ],
    benefits: ["Remote-friendly", "Design conference budget"],
    experience_level: "Mid Level",
    work_arrangement: "hybrid",
    job_type: ["full-time"],
  },
  {
    id: "fb-3",
    title: "Customer Success Manager",
    description:
      "Build long-term relationships with our customers and help them get the most from our platform.",
    category: "Customer",
    skills: ["Communication", "CRM", "SaaS"],
    requirements: [
      "2+ years in customer success or account management",
      "Excellent written and verbal communication",
    ],
    benefits: ["Bonus scheme", "Flexible hours"],
    experience_level: "Mid Level",
    work_arrangement: "hybrid",
    job_type: ["full-time"],
  },
];

export default function JobTemplatesScreen() {
  const insets = useSafeAreaInsets();
  const [templates, setTemplates] = useState<JobTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [genPrompt, setGenPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const aiConsented = useConsentStore((s) => s.aiConsented);
  const acceptAiConsent = useConsentStore((s) => s.acceptAiConsent);

  const load = async () => {
    setLoading(true);
    try {
      const res = await aiApi.listTemplates();
      const data = res.data.data ?? [];
      // Merge with fallbacks so the screen is always populated.
      setTemplates([...data, ...FALLBACK_TEMPLATES]);
    } catch {
      setTemplates(FALLBACK_TEMPLATES);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerate = async () => {
    if (!genPrompt.trim()) return;
    // AI data-processing consent must precede the first AI call
    // (App Store Guideline 5.1.2).
    if (aiConsented !== true) {
      setShowConsent(true);
      return;
    }
    setGenerating(true);
    try {
      const res = await aiApi.generateTemplate({ prompt: genPrompt.trim() });
      const tpl = res.data.data;
      if (tpl) {
        setTemplates((prev) => [{ ...tpl, is_ai_generated: true }, ...prev]);
        setGenPrompt("");
      }
    } catch {
      Alert.alert("Error", "Could not generate template. Try again later.");
    } finally {
      setGenerating(false);
    }
  };

  const useTemplate = (t: JobTemplate) => {
    // Pass template as params — create screen reads them to pre-fill.
    router.push({
      pathname: "/(employer)/job/create",
      params: {
        template: JSON.stringify(t),
      },
    });
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title="Job Templates" />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        {/* Generate new template */}
        <View className="px-4 pt-5">
          <LinearGradient
            colors={gradients.ctaSoft}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: 22, padding: 16, borderWidth: 1, borderColor: "rgba(124,58,237,0.15)" }}
          >
            <View className="flex-row items-center">
              <LinearGradient
                colors={gradients.cta}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" }}
              >
                <Ionicons name="sparkles" size={18} color="#FFFFFF" />
              </LinearGradient>
              <Text className="ml-2.5 text-base font-bold text-ink">
                Generate a new template
              </Text>
            </View>
            <TextInput
              className="mt-3 rounded-2xl border border-white bg-white px-4 py-3 text-sm text-ink"
              placeholder="e.g. DevOps engineer, mid-level, EU remote"
              placeholderTextColor={colors.ink.muted}
              value={genPrompt}
              onChangeText={setGenPrompt}
            />
            <Button
              title="Generate"
              className="mt-3"
              loading={generating}
              icon={<Ionicons name="sparkles" size={16} color="#FFFFFF" />}
              onPress={handleGenerate}
            />
          </LinearGradient>
        </View>

        {loading ? (
          <View className="items-center py-10">
            <ActivityIndicator color={colors.primary.DEFAULT} />
          </View>
        ) : (
          <View className="px-4 pt-4">
            {templates.map((t) => (
              <Card key={String(t.id)} className="mb-4" variant="elevated">
                <View className="flex-row items-start justify-between">
                  <LinearGradient
                    colors={gradients.logo}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", marginRight: 12 }}
                  >
                    <Ionicons name="document-text" size={20} color="#FFFFFF" />
                  </LinearGradient>
                  <View className="flex-1 pr-2">
                    <Text className="text-base font-bold text-ink">
                      {t.title}
                    </Text>
                    {t.category && (
                      <Text className="mt-0.5 text-xs font-semibold text-violet">{t.category}</Text>
                    )}
                  </View>
                  {t.is_ai_generated && (
                    <Badge text="AI" variant="primary" />
                  )}
                </View>
                <Text
                  className="mt-3 text-sm leading-5 text-ink-soft"
                  numberOfLines={3}
                >
                  {t.description}
                </Text>
                {t.skills && t.skills.length > 0 && (
                  <View className="mt-2 flex-row flex-wrap gap-1.5">
                    {t.skills.slice(0, 5).map((s) => (
                      <Badge key={s} text={s} variant="primary" size="md" />
                    ))}
                  </View>
                )}
                <Button
                  title="Use template"
                  variant="secondary"
                  className="mt-4"
                  icon={<Ionicons name="arrow-forward" size={16} color={colors.primary.DEFAULT} />}
                  onPress={() => useTemplate(t)}
                />
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      <AiConsentModal
        visible={showConsent}
        onAccept={() => {
          acceptAiConsent();
          setShowConsent(false);
        }}
        onDecline={() => setShowConsent(false)}
      />
    </View>
  );
}
