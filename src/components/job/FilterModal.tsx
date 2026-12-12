import { useCallback, useMemo, useRef, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import BottomSheet, { BottomSheetBackdrop, BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../ui/Button";
import { LocationInput } from "../ui/LocationInput";
import type { JobFilters, JobType, WorkArrangement } from "../../types/job";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../theme/colors";
import { shadows } from "../../theme/shadows";

interface FilterModalProps {
  bottomSheetRef: React.RefObject<BottomSheet>;
  filters: JobFilters;
  onApply: (filters: JobFilters) => void;
  resultCount?: number;
  /**
   * Height of anything drawn over the bottom of the screen (e.g. the floating
   * candidate tab bar), so the Apply button can scroll clear of it.
   */
  bottomOffset?: number;
}

const JOB_TYPES: { value: JobType; label: string }[] = [
  { value: "full-time", label: "Full Time" },
  { value: "part-time", label: "Part Time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
  { value: "temporary", label: "Temporary" },
];

const WORK_ARRANGEMENTS: { value: WorkArrangement; label: string }[] = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "on-site", label: "On-site" },
];

const EXPERIENCE_LEVELS = ["Entry Level", "Mid Level", "Senior", "Lead", "Executive"];

const DATE_POSTED_OPTIONS: { value: string; label: string }[] = [
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "Any time" },
];

function ChipSelect<T extends string>({
  options,
  selected,
  onToggle,
  multi = true,
}: {
  options: { value: T; label: string }[];
  selected: T[];
  onToggle: (value: T) => void;
  multi?: boolean;
}) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((opt) => {
        const isActive = selected.includes(opt.value);
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onToggle(opt.value)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
          >
            {isActive ? (
              <LinearGradient
                colors={gradients.cta}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", alignItems: "center" }}
              >
                <Ionicons name="checkmark" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text className="text-sm font-semibold text-white">{opt.label}</Text>
              </LinearGradient>
            ) : (
              <View className="rounded-full border border-border bg-white px-3.5 py-2">
                <Text className="text-sm font-medium text-ink-soft">{opt.label}</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** Section heading with a gradient icon tile. */
function SectionLabel({
  icon,
  title,
  first = false,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  first?: boolean;
}) {
  return (
    <View className={`mb-3 flex-row items-center ${first ? "" : "mt-6"}`}>
      <LinearGradient
        colors={gradients.ctaSoft}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", marginRight: 10 }}
      >
        <Ionicons name={icon} size={15} color={colors.violet.DEFAULT} />
      </LinearGradient>
      <Text className="text-[15px] font-bold text-ink">{title}</Text>
    </View>
  );
}

export function FilterModal({
  bottomSheetRef,
  filters: initialFilters,
  onApply,
  resultCount,
  bottomOffset = 0,
}: FilterModalProps) {
  const insets = useSafeAreaInsets();
  const snapPoints = useMemo(() => ["85%"], []);
  const [localFilters, setLocalFilters] = useState<JobFilters>(initialFilters);

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />
    ),
    []
  );

  const toggleJobType = (type: JobType) => {
    const current = localFilters.job_types ?? [];
    const updated = current.includes(type)
      ? current.filter((t) => t !== type)
      : [...current, type];
    setLocalFilters({ ...localFilters, job_types: updated });
  };

  const toggleWorkArrangement = (wa: WorkArrangement) => {
    const current = localFilters.work_arrangements ?? [];
    const updated = current.includes(wa)
      ? current.filter((w) => w !== wa)
      : [...current, wa];
    setLocalFilters({ ...localFilters, work_arrangements: updated });
  };

  const setExperienceLevel = (level: string) => {
    setLocalFilters({
      ...localFilters,
      experience_level: localFilters.experience_level === level ? undefined : level,
    });
  };

  const setDatePosted = (value: string) => {
    setLocalFilters({
      ...localFilters,
      date_posted: value as JobFilters["date_posted"],
    });
  };

  const resetFilters = () => {
    setLocalFilters({ q: initialFilters.q });
  };

  const handleApply = () => {
    onApply(localFilters);
    bottomSheetRef.current?.close();
  };

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      keyboardBehavior="extend"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      backdropComponent={renderBackdrop}
      backgroundStyle={{ borderRadius: 28 }}
      handleIndicatorStyle={{ backgroundColor: colors.borderStrong, width: 44 }}
    >
      <BottomSheetScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 20,
          paddingBottom: 24 + Math.max(bottomOffset, insets.bottom),
        }}
      >
        {/* Header */}
        <View className="mb-6 flex-row items-center justify-between">
          <View className="flex-row items-center">
            <LinearGradient
              colors={gradients.cta}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[{ width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center", marginRight: 12 }, shadows.brand]}
            >
              <Ionicons name="options" size={20} color="#FFFFFF" />
            </LinearGradient>
            <Text className="text-[24px] font-extrabold text-ink" style={{ letterSpacing: -0.4 }}>Filters</Text>
          </View>
          <TouchableOpacity
            onPress={resetFilters}
            className="flex-row items-center rounded-full bg-violet-light px-3.5 py-2"
            accessibilityRole="button"
          >
            <Ionicons name="refresh" size={14} color={colors.violet.DEFAULT} />
            <Text className="ml-1 text-sm font-semibold text-violet">Reset</Text>
          </TouchableOpacity>
        </View>

        {/* Location */}
        <SectionLabel icon="location-outline" title="Location" first />
        <LocationInput
          value={localFilters.location ?? ""}
          onSelect={(loc) => setLocalFilters({ ...localFilters, location: loc || undefined })}
          placeholder="Search city, region..."
          compact
        />

        {/* Job Type */}
        <SectionLabel icon="briefcase-outline" title="Job Type" />
        <ChipSelect
          options={JOB_TYPES}
          selected={localFilters.job_types ?? []}
          onToggle={toggleJobType}
        />

        {/* Work Arrangement */}
        <SectionLabel icon="laptop-outline" title="Work Arrangement" />
        <ChipSelect
          options={WORK_ARRANGEMENTS}
          selected={localFilters.work_arrangements ?? []}
          onToggle={toggleWorkArrangement}
        />

        {/* Salary Range */}
        <SectionLabel icon="cash-outline" title="Salary Range" />
        <View className="flex-row items-center gap-3">
          <View className="flex-1 rounded-2xl border border-border bg-background px-4 py-3">
            <Text className="text-xs text-ink-muted">Min</Text>
            <Text className="text-base font-bold text-ink">
              {localFilters.salary_min ? `£${localFilters.salary_min / 1000}k` : "Any"}
            </Text>
          </View>
          <Text className="text-ink-muted">—</Text>
          <View className="flex-1 rounded-2xl border border-border bg-background px-4 py-3">
            <Text className="text-xs text-ink-muted">Max</Text>
            <Text className="text-base font-bold text-ink">
              {localFilters.salary_max ? `£${localFilters.salary_max / 1000}k` : "Any"}
            </Text>
          </View>
        </View>

        {/* Quick salary presets */}
        <View className="mt-3 flex-row flex-wrap gap-1.5">
          {[
            { min: 0, max: 30000, label: "<£30k" },
            { min: 30000, max: 50000, label: "£30-50k" },
            { min: 50000, max: 80000, label: "£50-80k" },
            { min: 80000, max: 120000, label: "£80-120k" },
            { min: 120000, max: 0, label: "£120k+" },
          ].map((preset) => {
            const isActive =
              localFilters.salary_min === preset.min &&
              localFilters.salary_max === (preset.max || undefined);
            return (
              <TouchableOpacity
                key={preset.label}
                className={`rounded-full border px-2.5 py-1.5 ${
                  isActive ? "border-violet bg-violet-light" : "border-border bg-white"
                }`}
                onPress={() =>
                  setLocalFilters({
                    ...localFilters,
                    salary_min: preset.min || undefined,
                    salary_max: preset.max || undefined,
                  })
                }
              >
                <Text
                  className={`text-xs font-medium ${
                    isActive ? "text-violet" : "text-ink-muted"
                  }`}
                >
                  {preset.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Experience Level */}
        <SectionLabel icon="trending-up-outline" title="Experience Level" />
        <ChipSelect
          options={EXPERIENCE_LEVELS.map((l) => ({ value: l, label: l }))}
          selected={localFilters.experience_level ? [localFilters.experience_level] : []}
          onToggle={setExperienceLevel}
        />

        {/* Date Posted */}
        <SectionLabel icon="calendar-outline" title="Date Posted" />
        <ChipSelect
          options={DATE_POSTED_OPTIONS}
          selected={localFilters.date_posted ? [localFilters.date_posted] : ["all"]}
          onToggle={setDatePosted}
        />

        {/* Apply button */}
        <Button
          title={
            resultCount !== undefined
              ? `Show ${resultCount} Results`
              : "Apply Filters"
          }
          size="lg"
          className="mt-8"
          onPress={handleApply}
        />
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
