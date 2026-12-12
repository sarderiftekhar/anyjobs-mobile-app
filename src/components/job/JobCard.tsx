import { useRef, useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { PressableScale } from "../animation/PressableScale";
import { staggerDelay, MAX_ANIMATED_INDEX } from "../animation/entrance";
import { useEnter, BUILD } from "../animation/useEnter";
import { MorphPill } from "../ui/MorphPill";
import type { Job } from "../../types/job";
import { formatDistanceToNow } from "date-fns";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../theme/colors";
import { shadows } from "../../theme/shadows";
import { formatSalary } from "../../lib/salary";

interface JobCardProps {
  job: Job;
  onSaveToggle?: (jobId: number, isSaved: boolean) => void;
  onApply?: (jobId: number) => void;
  onPress?: (jobId: number) => void;
  showApplyButton?: boolean;
  index?: number;
}

export function JobCard({
  job,
  onSaveToggle,
  onApply,
  onPress,
  showApplyButton = true,
  index = 0,
}: JobCardProps) {
  // Swirl entrance, once on mount (staggered by list index, capped): the card
  // glides in on a curve from alternating sides, turning and growing into place.
  const side = index % 2 === 0 ? 1 : -1;
  const surfaceIn = useEnter({
    delay: staggerDelay(index),
    x: 26 * side,
    y: 40,
    rotate: 3.5 * side,
    scale: 0.9,
    duration: 560,
    enabled: index < MAX_ANIMATED_INDEX,
  });

  // Little "pop" on the heart when the job becomes saved (not on first render).
  const heartScale = useSharedValue(1);
  const wasSaved = useRef(!!job.is_saved);
  useEffect(() => {
    const saved = !!job.is_saved;
    if (saved && !wasSaved.current) {
      heartScale.value = withSequence(
        withTiming(1.3, { duration: 110, reduceMotion: ReduceMotion.System }),
        withSpring(1, { damping: 7, stiffness: 320, mass: 0.6, reduceMotion: ReduceMotion.System })
      );
    }
    wasSaved.current = saved;
  }, [job.is_saved, heartScale]);
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  const postedAgo = job.posted_at
    ? formatDistanceToNow(new Date(job.posted_at), { addSuffix: true })
    : "";

  const salaryText = formatSalary(job.salary, "short");

  const featured = !!job.is_featured;
  // Layered build-up: card surface first (surfaceIn above), content after.
  const contentIn = useEnter({
    delay: staggerDelay(index) + BUILD.content,
    y: 6,
    duration: 360,
    enabled: index < MAX_ANIMATED_INDEX,
  });

  const body = (
    <View style={s.card}>
     <Animated.View style={contentIn}>
      {/* Company row */}
      <View style={s.row}>
        <View style={s.companyRow}>
          <LinearGradient
            colors={gradients.logo}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.companyLogo}
          >
            <Text style={s.companyLogoText}>
              {job.company.name.slice(0, 2).toUpperCase()}
            </Text>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={s.companyName} numberOfLines={1}>{job.company.name}</Text>
            {postedAgo ? (
              <View style={s.postedRow}>
                <Ionicons name="time-outline" size={11} color={colors.ink.muted} />
                <Text style={s.postedDate} numberOfLines={1}>{postedAgo}</Text>
              </View>
            ) : null}
          </View>
        </View>
        {onSaveToggle && (
          <PressableScale
            onPress={() => onSaveToggle(job.id, !!job.is_saved)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={[s.saveBtn, job.is_saved && s.saveBtnActive]}
            scaleTo={0.88}
            accessibilityRole="button"
            accessibilityLabel={job.is_saved ? "Remove from saved jobs" : "Save job"}
          >
            <Animated.View style={heartStyle}>
              <Ionicons
                name={job.is_saved ? "heart" : "heart-outline"}
                size={18}
                color={job.is_saved ? colors.danger : colors.ink.soft}
              />
            </Animated.View>
          </PressableScale>
        )}
      </View>

      {/* Featured / Urgent */}
      {(job.is_featured || job.is_urgent) && (
        <View style={s.badgeRow}>
          {job.is_featured && (
            <View style={[s.badge, { backgroundColor: "#FFF7ED" }]}>
              <Ionicons name="star" size={11} color="#F59E0B" />
              <Text style={[s.badgeText, { color: "#B45309" }]}>Featured</Text>
            </View>
          )}
          {job.is_urgent && (
            <View style={[s.badge, { backgroundColor: "#FEF2F2" }]}>
              <Ionicons name="flash" size={11} color="#DC2626" />
              <Text style={[s.badgeText, { color: "#DC2626" }]}>Urgent</Text>
            </View>
          )}
        </View>
      )}

      {/* Title */}
      <Text style={s.title} numberOfLines={2}>{job.title}</Text>

      {/* Meta pills */}
      <View style={s.metaRow}>
        <View style={[s.metaPill, { flexShrink: 1 }]}>
          <Ionicons name="location" size={12} color={colors.primary.DEFAULT} />
          <Text style={s.metaText} numberOfLines={1}>{job.location}</Text>
        </View>
        <View style={[s.metaPill, { backgroundColor: colors.violet.light, flexShrink: 0 }]}>
          <Ionicons name="laptop-outline" size={12} color={colors.violet.DEFAULT} />
          <Text style={[s.metaText, { color: colors.violet.DEFAULT }]} numberOfLines={1}>
            {job.work_arrangement}
          </Text>
        </View>
      </View>

      {/* Skills */}
      {job.skills.length > 0 && (
        <View style={s.skillsRow}>
          {job.skills.slice(0, 4).map((skill) => (
            <View key={skill} style={s.skillBadge}>
              <Text style={s.skillText} numberOfLines={1}>{skill}</Text>
            </View>
          ))}
          {job.skills.length > 4 && (
            <View style={s.skillBadge}>
              <Text style={[s.skillText, { color: colors.ink.muted }]}>+{job.skills.length - 4}</Text>
            </View>
          )}
        </View>
      )}

      {/* Salary + apply */}
      <View style={s.footer}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Text style={s.salaryLabel}>Salary</Text>
          <Text style={s.salary} numberOfLines={1}>{salaryText ?? "Not disclosed"}</Text>
        </View>
        {job.has_applied ? (
          <View style={s.appliedBanner}>
            <Ionicons name="checkmark-circle" size={16} color={colors.success} />
            <Text style={s.appliedText}>Applied</Text>
          </View>
        ) : showApplyButton ? (
          <MorphPill height={42} color={colors.primary.DEFAULT} delay={staggerDelay(index) + 380}>
          <PressableScale
            activeOpacity={0.9}
            scaleTo={0.94}
            accessibilityRole="button"
            onPress={() => {
              if (onApply) onApply(job.id);
              else router.push(`/(candidate)/apply/${job.id}`);
            }}
          >
            <LinearGradient
              colors={gradients.cta}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[s.applyBtn, shadows.brand]}
            >
              <Text style={s.applyBtnText}>Quick Apply</Text>
              <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
            </LinearGradient>
          </PressableScale>
          </MorphPill>
        ) : null}
      </View>
     </Animated.View>
    </View>
  );

  return (
    <Animated.View style={[s.cardWrap, shadows.cardHover, surfaceIn]}>
      <PressableScale
        scaleTo={0.975}
        accessibilityRole="button"
        onPress={() =>
          onPress
            ? onPress(job.id)
            : router.push(`/(candidate)/job/${job.id}`)
        }
      >
        {featured ? (
          // Featured jobs get a glowing gradient frame.
          <LinearGradient
            colors={gradients.featured}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.featuredFrame}
          >
            {body}
          </LinearGradient>
        ) : (
          <View style={s.plainFrame}>{body}</View>
        )}
      </PressableScale>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  cardWrap: {
    marginBottom: 16,
  },
  featuredFrame: {
    borderRadius: 24,
    padding: 1.5,
  },
  plainFrame: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22.5,
    padding: 18,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  companyRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  companyLogo: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  companyLogoText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  companyName: {
    fontSize: 14,
    color: colors.ink.DEFAULT,
    fontWeight: "600",
  },
  postedRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  postedDate: {
    fontSize: 11.5,
    color: colors.ink.muted,
    marginLeft: 3,
  },
  saveBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnActive: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  badgeRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 14,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  title: {
    fontSize: 19,
    fontWeight: "800",
    color: colors.ink.DEFAULT,
    marginTop: 12,
    lineHeight: 25,
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 10,
  },
  metaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: colors.primary.light,
  },
  metaText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primary.DEFAULT,
    flexShrink: 1,
  },
  skillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 12,
  },
  skillBadge: {
    maxWidth: "100%",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  skillText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.ink.soft,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderStyle: "dashed",
  },
  salaryLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.ink.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  salary: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.ink.DEFAULT,
    marginTop: 1,
  },
  appliedBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  appliedText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: "700",
    color: "#16A34A",
  },
  applyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    paddingVertical: 11,
    paddingHorizontal: 18,
  },
  applyBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});
