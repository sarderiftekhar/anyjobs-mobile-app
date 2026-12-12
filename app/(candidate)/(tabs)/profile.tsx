import { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useForm, Controller } from "react-hook-form";
import { useAuthStore } from "../../../src/stores/authStore";
import {
  useUpdateProfile,
  useAddExperience,
  useDeleteExperience,
  useAddEducation,
  useDeleteEducation,
  useUpdateAvatar,
  useDeleteAvatar,
} from "../../../src/hooks/useProfile";
import { Avatar, Card, Badge, Button } from "../../../src/components/ui";
import { PressableScale } from "../../../src/components/animation/PressableScale";
import { enterUp, nativeOnly } from "../../../src/components/animation/entrance";
import type { Experience, Education } from "../../../src/types/user";
import { MAX_CONTENT_WIDTH } from "../../../src/theme/layout";
import { KEYBOARD_BEHAVIOR } from "../../../src/lib/keyboard";
import { useApplications } from "../../../src/hooks/useApplications";
import { useSavedJobs } from "../../../src/hooks/useJobs";
import { candidateExtrasApi } from "../../../src/api/candidateExtras";
import { useQuery } from "@tanstack/react-query";

/** Live counts for the profile stats row. */
function useProfileStats() {
  const applications = useApplications();
  const saved = useSavedJobs();
  // Same query key as the Interviews screen, so they share one cache entry.
  const interviews = useQuery({
    queryKey: ["candidate", "interviews"],
    queryFn: () => candidateExtrasApi.interviews.list(),
  });
  return {
    applications: applications.data?.pages[0]?.meta.total,
    saved: saved.data?.length,
    interviews: interviews.data
      ? interviews.data.upcoming.length + interviews.data.awaiting.length
      : undefined,
  };
}
import { format } from "date-fns";
import { useCandidateTabBar } from "../../../src/hooks/useCandidateTabBar";
import { appendFile } from "../../../src/lib/formFile";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../../../src/components/ui/GradientHero";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";
import { useLightStatusBar } from "../../../src/hooks/useLightStatusBar";

function LinkRow({
  icon,
  label,
  onPress,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <PressableScale
      className={`flex-row items-center justify-between py-3.5 ${last ? "" : "border-b border-gray-100"}`}
      onPress={onPress}
      scaleTo={0.985}
      activeOpacity={0.7}
      accessibilityRole="button"
    >
      <View className="flex-row items-center">
        <View className="h-8 w-8 items-center justify-center rounded-lg bg-violet-light">
          <Ionicons name={icon} size={16} color={colors.violet.DEFAULT} />
        </View>
        <Text className="ml-3 text-[15px] text-ink">{label}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.borderStrong} />
    </PressableScale>
  );
}

type MenuItem = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  route: string;
};

type MenuGroupDef = {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  /** Short names for the grey summary line shown under the group name. */
  summary: string;
  items: MenuItem[];
};

const PROFILE_GROUPS: MenuGroupDef[] = [
  {
    key: "personal",
    icon: "person-outline",
    label: "Personal details",
    summary: "Basic info · Contact · Location",
    items: [
      { icon: "person-outline", label: "Basic info", route: "/(candidate)/profile/edit/basic-info" },
      { icon: "call-outline", label: "Contact info", route: "/(candidate)/profile/edit/contact" },
      { icon: "location-outline", label: "Location", route: "/(candidate)/profile/edit/location" },
    ],
  },
  {
    key: "work",
    icon: "briefcase-outline",
    label: "Work profile",
    summary: "Professional details · Job preferences · Where you can work",
    items: [
      { icon: "briefcase-outline", label: "Professional details", route: "/(candidate)/profile/edit/professional" },
      { icon: "options-outline", label: "Job preferences", route: "/(candidate)/profile/edit/preferences" },
      { icon: "globe-outline", label: "Where you can work", route: "/(candidate)/profile/work-authorisation" },
    ],
  },
  {
    key: "qualifications",
    icon: "ribbon-outline",
    label: "Qualifications",
    summary: "Certifications · Languages · References",
    items: [
      { icon: "ribbon-outline", label: "Certifications", route: "/(candidate)/profile/certifications" },
      { icon: "language-outline", label: "Languages", route: "/(candidate)/profile/languages" },
      { icon: "people-outline", label: "References", route: "/(candidate)/profile/references" },
    ],
  },
  {
    key: "documents",
    icon: "document-attach-outline",
    label: "CVs & cover letters",
    summary: "My CVs · Cover letters",
    items: [
      { icon: "document-attach-outline", label: "My CVs", route: "/(candidate)/profile/cvs" },
      { icon: "document-text-outline", label: "Cover letters", route: "/(candidate)/profile/cover-letters" },
    ],
  },
];

/** A menu row that expands in place to show its related items. */
function MenuGroup({
  group,
  open,
  onToggle,
  last,
}: {
  group: MenuGroupDef;
  open: boolean;
  onToggle: () => void;
  last?: boolean;
}) {
  return (
    <View className={last ? "" : "border-b border-gray-100"}>
      <PressableScale
        className="flex-row items-center justify-between py-3.5"
        onPress={onToggle}
        scaleTo={0.985}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={group.label}
        accessibilityHint={open ? "Collapses this section" : `Shows ${group.summary.replace(/ · /g, ", ")}`}
      >
        <View className="flex-1 flex-row items-center pr-3">
          <LinearGradient
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" }}
          >
            <Ionicons name={group.icon} size={19} color="#FFFFFF" />
          </LinearGradient>
          <View className="ml-3 flex-1">
            <Text className="text-base font-semibold text-ink">{group.label}</Text>
            {!open && (
              <Text className="mt-0.5 text-xs text-ink-muted" numberOfLines={1}>
                {group.summary}
              </Text>
            )}
          </View>
        </View>
        <View className={`h-7 w-7 items-center justify-center rounded-full ${open ? "bg-violet-light" : "bg-background"}`}>
          <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={open ? colors.violet.DEFAULT : colors.ink.muted} />
        </View>
      </PressableScale>
      {open && (
        <Animated.View
          style={{ marginBottom: 8, marginLeft: 52 }}
          entering={nativeOnly(FadeIn.duration(180).reduceMotion(ReduceMotion.System))}
        >
          {group.items.map((item, i) => (
            <LinkRow
              key={item.route}
              icon={item.icon}
              label={item.label}
              onPress={() => router.push(item.route as never)}
              last={i === group.items.length - 1}
            />
          ))}
        </Animated.View>
      )}
    </View>
  );
}

function ExperienceModal({
  visible,
  onClose,
  onSave,
  isLoading,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
  isLoading: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      title: "",
      company: "",
      location: "",
      start_date: "",
      description: "",
      is_current: false,
    },
  });

  const submit = (data: any) => {
    onSave(data);
    reset();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView
        className="flex-1 bg-white"
        behavior={KEYBOARD_BEHAVIOR}
      >
      <View
        className="w-full flex-1 self-center px-6 pt-6"
        style={{
          maxWidth: MAX_CONTENT_WIDTH,
          // pageSheet only exists on iOS; on Android the modal is full screen.
          paddingTop: Platform.OS === "android" ? insets.top + 24 : 24,
          paddingBottom: insets.bottom + 16,
        }}
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-xl font-bold text-ink">Add Experience</Text>
          <PressableScale onPress={onClose} scaleTo={0.88} accessibilityRole="button" accessibilityLabel="Close">
            <Ionicons name="close" size={24} color="#1A2230" />
          </PressableScale>
        </View>

        <ScrollView className="mt-6" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Controller
            control={control}
            name="title"
            rules={{ required: true }}
            render={({ field: { onChange, value } }) => (
              <View className="mb-4">
                <Text className="mb-1.5 text-sm font-medium text-ink">Job Title *</Text>
                <TextInput
                  className="rounded-md border border-border px-3 py-3 text-base text-ink"
                  placeholder="e.g. Frontend Developer"
                  value={value}
                  onChangeText={onChange}
                />
              </View>
            )}
          />
          <Controller
            control={control}
            name="company"
            rules={{ required: true }}
            render={({ field: { onChange, value } }) => (
              <View className="mb-4">
                <Text className="mb-1.5 text-sm font-medium text-ink">Company *</Text>
                <TextInput
                  className="rounded-md border border-border px-3 py-3 text-base text-ink"
                  placeholder="e.g. TechCorp"
                  value={value}
                  onChangeText={onChange}
                />
              </View>
            )}
          />
          <Controller
            control={control}
            name="location"
            render={({ field: { onChange, value } }) => (
              <View className="mb-4">
                <Text className="mb-1.5 text-sm font-medium text-ink">Location</Text>
                <TextInput
                  className="rounded-md border border-border px-3 py-3 text-base text-ink"
                  placeholder="e.g. London, UK"
                  value={value}
                  onChangeText={onChange}
                />
              </View>
            )}
          />
          <Controller
            control={control}
            name="start_date"
            rules={{ required: true }}
            render={({ field: { onChange, value } }) => (
              <View className="mb-4">
                <Text className="mb-1.5 text-sm font-medium text-ink">Start Date *</Text>
                <TextInput
                  className="rounded-md border border-border px-3 py-3 text-base text-ink"
                  placeholder="YYYY-MM-DD"
                  value={value}
                  onChangeText={onChange}
                />
              </View>
            )}
          />
          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, value } }) => (
              <View className="mb-4">
                <Text className="mb-1.5 text-sm font-medium text-ink">Description</Text>
                <TextInput
                  className="min-h-[100px] rounded-md border border-border px-3 py-3 text-base text-ink"
                  placeholder="Describe your responsibilities..."
                  value={value}
                  onChangeText={onChange}
                  multiline
                  textAlignVertical="top"
                />
              </View>
            )}
          />
        </ScrollView>

        <Button title="Save" loading={isLoading} onPress={handleSubmit(submit)} />
      </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Small gradient icon tile for card headings. */
function SectionIcon({ icon }: { icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <LinearGradient
      colors={gradients.cta}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" }}
    >
      <Ionicons name={icon} size={17} color="#FFFFFF" />
    </LinearGradient>
  );
}

function Stat({ value, label }: { value: number | undefined; label: string }) {
  return (
    <View className="flex-1 items-center">
      <Text className="text-[26px] font-extrabold text-ink" style={{ letterSpacing: -0.5 }}>{value ?? "–"}</Text>
      <Text
        className="mt-0.5 text-xs font-medium text-ink-muted"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {label}
      </Text>
    </View>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const tabBar = useCandidateTabBar();
  const stats = useProfileStats();
  useLightStatusBar();
  const { user, logout } = useAuthStore();
  const updateProfile = useUpdateProfile();
  const addExperience = useAddExperience();
  const deleteExperience = useDeleteExperience();
  const addEducation = useAddEducation();
  const deleteEducation = useDeleteEducation();

  const [showExpModal, setShowExpModal] = useState(false);
  // Which menu group is expanded; only one at a time, all closed at first.
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const updateAvatar = useUpdateAvatar();
  const deleteAvatar = useDeleteAvatar();
  const avatarBusy = updateAvatar.isPending || deleteAvatar.isPending;
  const [enterIdentity, enterStats] = useMemo(() => [enterUp(0), enterUp(40)], []);

  const pickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Photo access needed", "Allow photo library access in Settings to add a profile photo.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    const asset = result.canceled ? null : result.assets?.[0];
    if (!asset) return;
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      Alert.alert("Photo too large", "Please choose a photo under 5 MB.");
      return;
    }
    const form = new FormData();
    try {
      await appendFile(form, "avatar", {
        uri: asset.uri,
        name: asset.fileName ?? asset.uri.split("/").pop() ?? "avatar.jpg",
        type: asset.mimeType ?? "image/jpeg",
      });
      await updateAvatar.mutateAsync(form);
    } catch (e: any) {
      Alert.alert("Upload failed", e?.response?.data?.message ?? "Please try again.");
    }
  };

  const handleAvatarPress = () => {
    if (!user?.profile?.avatar_url) {
      pickAvatar();
      return;
    }
    Alert.alert("Profile photo", undefined, [
      { text: "Choose a new photo", onPress: pickAvatar },
      {
        text: "Remove photo",
        style: "destructive",
        onPress: () =>
          deleteAvatar.mutate(undefined, {
            onError: () => Alert.alert("Couldn't remove photo", "Please try again."),
          }),
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleAddExperience = async (data: any) => {
    try {
      await addExperience.mutateAsync(data);
      setShowExpModal(false);
    } catch {
      Alert.alert("Error", "Failed to add experience.");
    }
  };

  const handleDeleteExperience = (id: number) => {
    Alert.alert("Delete Experience", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteExperience.mutate(id),
      },
    ]);
  };

  // Calculate profile strength
  const strengthItems = [
    !!user?.profile?.title,
    !!user?.profile?.bio,
    (user?.experiences?.length ?? 0) > 0,
    (user?.educations?.length ?? 0) > 0,
    (user?.skills?.length ?? 0) > 0,
    !!user?.profile?.avatar_url,
  ];
  const strengthPercent = Math.round(
    (strengthItems.filter(Boolean).length / strengthItems.length) * 100
  );

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingBottom: tabBar.height + 32 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Gradient hero — avatar + identity */}
      <GradientHero style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 56 }}>
        <View className="flex-row items-center justify-end">
          <PressableScale
            className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
            onPress={() => router.push("/(candidate)/settings")}
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel="Settings"
          >
            <Ionicons name="settings-outline" size={20} color="#FFFFFF" />
          </PressableScale>
        </View>

        <Animated.View entering={enterIdentity}>
        <View className="mt-2 items-center">
          <View
            className="rounded-full border border-white/25 bg-white/15 p-1.5"
            style={shadows.cardHover}
          >
            <PressableScale
              activeOpacity={0.8}
              scaleTo={0.95}
              onPress={handleAvatarPress}
              disabled={avatarBusy}
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
            >
              <Avatar name={user?.name} size="xl" uri={user?.profile?.avatar_url} />
              <LinearGradient
                colors={gradients.cta}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ position: "absolute", bottom: 0, right: 0, width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center" }}
              >
                {avatarBusy ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="camera" size={15} color="#fff" />
                )}
              </LinearGradient>
            </PressableScale>
          </View>
          <Text className="mt-3 text-2xl font-extrabold text-white" style={{ letterSpacing: -0.3 }}>{user?.name}</Text>
          <Text className="mt-0.5 text-sm text-white/75">
            {user?.profile?.title ?? "Add your professional title"}
          </Text>
          {user?.profile?.location && (
            <View className="mt-1.5 flex-row items-center">
              <Ionicons name="location-outline" size={14} color="rgba(255,255,255,0.75)" />
              <Text className="ml-1 text-sm text-white/75">
                {user.profile.location}
              </Text>
            </View>
          )}
        </View>
        </Animated.View>
      </GradientHero>

      {/* Stats row — overlaps the hero edge */}
      <View className="-mt-10">
      <Animated.View entering={enterStats}>
      <View
        className="mx-4 flex-row rounded-3xl border border-border bg-surface px-4 py-5"
        style={shadows.cardHover}
      >
        <Stat value={stats.applications} label="Applications" />
        <View className="mx-2 w-px bg-border" />
        <Stat value={stats.saved} label="Saved" />
        <View className="mx-2 w-px bg-border" />
        <Stat value={stats.interviews} label="Interviews" />
      </View>
      </Animated.View>
      </View>

      {/* Profile strength */}
      <Card className="mx-4 mt-4" delay={50}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <SectionIcon icon="trending-up" />
            <Text className="ml-2.5 text-base font-bold text-ink">
              Profile Strength
            </Text>
          </View>
          <View className="rounded-full bg-violet-light px-2.5 py-1">
            <Text className="text-sm font-extrabold text-violet">{strengthPercent}%</Text>
          </View>
        </View>
        <View className="mt-4 h-2.5 overflow-hidden rounded-full bg-primary/10">
          <LinearGradient
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ height: 10, borderRadius: 999, width: `${strengthPercent}%` }}
          />
        </View>
        {strengthPercent < 100 && (
          <Text className="mt-2.5 text-xs text-ink-muted">
            {!user?.profile?.title && "Add a professional title. "}
            {(user?.experiences?.length ?? 0) === 0 && "Add work experience. "}
            {(user?.skills?.length ?? 0) === 0 && "Add your skills. "}
          </Text>
        )}
      </Card>

      {/* Experience section */}
      <Card className="mx-4 mt-4" delay={120}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <SectionIcon icon="briefcase-outline" />
            <Text className="ml-2.5 text-base font-bold text-ink">Experience</Text>
          </View>
          <PressableScale onPress={() => setShowExpModal(true)} scaleTo={0.85} accessibilityRole="button" accessibilityLabel="Add experience">
            <View className="h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <Ionicons name="add" size={20} color={colors.primary.DEFAULT} />
            </View>
          </PressableScale>
        </View>
        {user?.experiences && user.experiences.length > 0 ? (
          user.experiences.map((exp) => (
            <View key={exp.id} className="mt-3 rounded-2xl bg-background p-3">
              <View className="flex-row items-start justify-between">
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-ink">
                    {exp.title}
                  </Text>
                  <Text className="text-xs text-ink-muted">
                    {exp.company}
                    {exp.location ? ` · ${exp.location}` : ""}
                  </Text>
                  <Text className="text-xs text-ink-muted">
                    {exp.start_date} — {exp.is_current ? "Present" : exp.end_date}
                  </Text>
                </View>
                <PressableScale onPress={() => handleDeleteExperience(exp.id)} scaleTo={0.85} accessibilityRole="button" accessibilityLabel="Delete experience">
                  <Ionicons name="trash-outline" size={16} color="#EF4444" />
                </PressableScale>
              </View>
              {exp.description && (
                <Text className="mt-1 text-xs text-ink-muted" numberOfLines={2}>
                  {exp.description}
                </Text>
              )}
            </View>
          ))
        ) : (
          <Text className="mt-2 text-sm text-ink-muted">
            Add your work experience to stand out to employers.
          </Text>
        )}
      </Card>

      {/* Education section */}
      <Card className="mx-4 mt-4" delay={180}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <SectionIcon icon="school-outline" />
            <Text className="ml-2.5 text-base font-bold text-ink">Education</Text>
          </View>
          <PressableScale scaleTo={0.85} accessibilityRole="button" accessibilityLabel="Add education">
            <View className="h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <Ionicons name="add" size={20} color={colors.primary.DEFAULT} />
            </View>
          </PressableScale>
        </View>
        {user?.educations && user.educations.length > 0 ? (
          user.educations.map((edu) => (
            <View key={edu.id} className="mt-3 rounded-2xl bg-background p-3">
              <Text className="text-sm font-semibold text-ink">
                {edu.degree} {edu.field ? `in ${edu.field}` : ""}
              </Text>
              <Text className="text-xs text-ink-muted">
                {edu.school} · {edu.start_date} — {edu.end_date ?? "Present"}
              </Text>
            </View>
          ))
        ) : (
          <Text className="mt-2 text-sm text-ink-muted">
            Add your education background.
          </Text>
        )}
      </Card>

      {/* Skills section */}
      <Card className="mx-4 mt-4" delay={240}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <SectionIcon icon="flash-outline" />
            <Text className="ml-2.5 text-base font-bold text-ink">Skills</Text>
          </View>
          <PressableScale scaleTo={0.85} accessibilityRole="button" accessibilityLabel="Add skills">
            <View className="h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <Ionicons name="add" size={20} color={colors.primary.DEFAULT} />
            </View>
          </PressableScale>
        </View>
        {user?.skills && user.skills.length > 0 ? (
          <View className="mt-3 flex-row flex-wrap gap-2">
            {user.skills.map((skill) => (
              <Badge key={skill.id} text={skill.name} variant="primary" size="md" />
            ))}
          </View>
        ) : (
          <Text className="mt-2 text-sm text-ink-muted">
            Add your skills to match with relevant jobs.
          </Text>
        )}
      </Card>

      {/* Bio section */}
      <Card className="mx-4 mt-4" delay={300}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <SectionIcon icon="person-outline" />
            <Text className="ml-2.5 text-base font-bold text-ink">About</Text>
          </View>
          <PressableScale onPress={() => router.push("/(candidate)/profile/edit/professional")} scaleTo={0.85} accessibilityRole="button" accessibilityLabel="Edit about">
            <View className="h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <Ionicons name="create-outline" size={17} color={colors.primary.DEFAULT} />
            </View>
          </PressableScale>
        </View>
        <Text className="mt-2 text-sm text-ink-muted">
          {user?.profile?.bio ?? "Tell employers about yourself, your career goals, and what makes you unique."}
        </Text>
      </Card>

      {/* Manage profile */}
      <Text className="px-5 pb-2.5 pt-7 text-xs font-bold uppercase tracking-wider text-ink-muted">
        Manage profile
      </Text>
      <Card className="mx-4" delay={340} animated={false}>
        {PROFILE_GROUPS.map((g, i) => (
          <MenuGroup
            key={g.key}
            group={g}
            open={openGroup === g.key}
            onToggle={() => setOpenGroup((cur) => (cur === g.key ? null : g.key))}
            last={i === PROFILE_GROUPS.length - 1}
          />
        ))}
      </Card>

      {/* Sign out */}
      <View className="mx-4 mt-8">
        <Button
          title="Sign Out"
          variant="outline"
          onPress={logout}
          icon={<Ionicons name="log-out-outline" size={18} color={colors.primary.DEFAULT} />}
        />
      </View>

      {/* Experience modal */}
      <ExperienceModal
        visible={showExpModal}
        onClose={() => setShowExpModal(false)}
        onSave={handleAddExperience}
        isLoading={addExperience.isPending}
      />
    </ScrollView>
  );
}
