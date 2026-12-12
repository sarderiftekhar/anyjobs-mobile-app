import { useEffect, useState } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card, Badge } from "../ui";
import { aiApi } from "../../api/ai";
import type { MatchJobResult } from "../../types/ai";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../theme/colors";

/**
 * Shows AI match score + brief reasoning for the current candidate vs. a job.
 * Fails silently (renders nothing) — this is an enhancement, not core.
 */
export function MatchScoreCard({ jobId }: { jobId: number }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<MatchJobResult | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await aiApi.matchJob(jobId);
        if (!mounted) return;
        setData(res.data.data ?? null);
      } catch {
        if (mounted) setFailed(true);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [jobId]);

  if (failed) return null;

  if (loading) {
    return (
      <Card className="mt-4 bg-violet-light">
        <View className="flex-row items-center">
          <ActivityIndicator size="small" color={colors.violet.DEFAULT} />
          <Text className="ml-2 text-sm text-ink-muted">
            Calculating match score...
          </Text>
        </View>
      </Card>
    );
  }

  if (!data) return null;

  const scoreColor =
    data.score >= 80 ? "#22C55E" : data.score >= 60 ? "#F59E0B" : "#EF4444";

  return (
    <Card className="mt-4" variant="elevated">
      <View className="flex-row items-center">
        <LinearGradient
          colors={gradients.cta}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center", marginRight: 10 }}
        >
          <Ionicons name="sparkles" size={17} color="#FFFFFF" />
        </LinearGradient>
        <Text className="text-base font-bold text-ink">
          AI Match Score
        </Text>
      </View>
      <View className="mt-4 flex-row items-center">
        <Text className="text-4xl font-extrabold" style={{ color: scoreColor, letterSpacing: -1 }}>
          {Math.round(data.score)}%
        </Text>
        <View className="ml-4 flex-1">
          <View className="h-3 overflow-hidden rounded-full bg-background">
            <LinearGradient
              colors={[scoreColor, scoreColor]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ height: 12, borderRadius: 999, width: `${Math.min(100, data.score)}%` }}
            />
          </View>
        </View>
      </View>
      {data.reasoning && (
        <Text className="mt-3 text-sm text-ink-muted">{data.reasoning}</Text>
      )}
      {data.missing_skills && data.missing_skills.length > 0 && (
        <View className="mt-3">
          <Text className="text-xs font-medium text-ink">Skills to add</Text>
          <View className="mt-1.5 flex-row flex-wrap gap-1.5">
            {data.missing_skills.slice(0, 6).map((s) => (
              <Badge key={s} text={s} variant="warning" />
            ))}
          </View>
        </View>
      )}
    </Card>
  );
}
