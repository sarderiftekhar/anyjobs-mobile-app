import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useJobDetail } from "../../../src/hooks/useJobs";
import { useApplyToJob } from "../../../src/hooks/useApplications";
import { useCvs, useUploadCv } from "../../../src/hooks/useCvs";
import { useAuthStore } from "../../../src/stores/authStore";
import { Button, Card, EmptyState, LoadingSpinner } from "../../../src/components/ui";
import { ChipSelect } from "../../../src/components/form";
import { config } from "../../../src/constants/config";
import { ReportAiContent } from "../../../src/components/ai/ReportAiContent";
import apiClient from "../../../src/api/client";
import { applicationsApi } from "../../../src/api/applications";
import {
  ScreeningQuestionField,
  isAnswered,
} from "../../../src/components/application/ScreeningQuestionField";
import { alertIfUpgradeRequired, validationErrors } from "../../../src/lib/apiErrors";
import { applyButtonTitle, openOutsideApply } from "../../../src/lib/applyRoute";
import type { ScreeningAnswer } from "../../../src/types/job";
import { StickyFooter } from "../../../src/components/ui/StickyFooter";
import { KEYBOARD_BEHAVIOR } from "../../../src/lib/keyboard";
import { LinearGradient } from "expo-linear-gradient";
import { GradientHero } from "../../../src/components/ui/GradientHero";
import { StatusBar } from "expo-status-bar";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";
import { appendFile } from "../../../src/lib/formFile";
import { COVER_LETTER_MAX, cleanCoverLetter } from "../../../src/lib/coverLetter";
import { useCoverLetters } from "../../../src/hooks/useCoverLetters";

type PickedDoc = { uri: string; name: string; type: string; size?: number };

const formatFileSize = (bytes: number) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const displayFilename = (name: string) => {
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
};

type Step = "cv" | "questions" | "cover-letter" | "review";

// Same values as the web apply form's "Additional information".
const NOTICE_PERIODS = [
  { value: "immediate", label: "Immediate" },
  { value: "1_week", label: "1 week" },
  { value: "2_weeks", label: "2 weeks" },
  { value: "1_month", label: "1 month" },
  { value: "2_months", label: "2 months" },
  { value: "3_months", label: "3 months" },
];
const REMOTE_PREFERENCES = [
  { value: "remote_only", label: "Remote only" },
  { value: "hybrid", label: "Hybrid" },
  { value: "on_site", label: "On-site" },
  { value: "no_preference", label: "No preference" },
];

export default function ApplyScreen() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const parsedJobId = jobId ? parseInt(jobId, 10) : NaN;
  const user = useAuthStore((s) => s.user);

  const { data: job, isLoading: jobLoading } = useJobDetail(parsedJobId);
  const applyMutation = useApplyToJob();
  const { data: cvs, isLoading: cvsLoading, refetch: refetchCvs } = useCvs();
  const { data: savedLetters } = useCoverLetters();
  const uploadCvMutation = useUploadCv();

  const [step, setStep] = useState<Step>("cv");
  const [coverLetter, setCoverLetter] = useState("");
  const [selectedCvId, setSelectedCvId] = useState<number | undefined>();
  const [aiGenerating, setAiGenerating] = useState(false);
  // Last AI-written draft, so it can be reported (Play AI-content policy).
  const [aiDraft, setAiDraft] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [documents, setDocuments] = useState<PickedDoc[]>([]);
  const [answers, setAnswers] = useState<Record<string, ScreeningAnswer>>({});
  const [answerErrors, setAnswerErrors] = useState<Record<string, string>>({});
  const [noticePeriod, setNoticePeriod] = useState("");
  const [remotePreference, setRemotePreference] = useState("");
  const [consent, setConsent] = useState(false);
  const additionalComplete = !!noticePeriod && !!remotePreference && consent;

  const questions = job?.screening_questions ?? [];

  const setAnswer = (id: string, value: ScreeningAnswer) => {
    setAnswers((a) => ({ ...a, [id]: value }));
    if (answerErrors[id]) setAnswerErrors(({ [id]: _, ...rest }) => rest);
  };

  /** Client-side check of required questions; the server re-validates. */
  const checkAnswers = () => {
    const errors: Record<string, string> = {};
    for (const q of questions) {
      if (q.required && !isAnswered(answers[q.id])) {
        errors[q.id] = "Please answer this question.";
      }
    }
    setAnswerErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Every question is sent, blank when unanswered: the backend treats a
  // request without `answers` as an older app that can't show questions.
  const answersPayload = () =>
    Object.fromEntries(questions.map((q) => [q.id, answers[q.id] ?? ""]));

  // Auto-select the primary CV when CVs load
  useEffect(() => {
    if (!cvs || cvs.length === 0 || selectedCvId !== undefined) return;
    const primary = cvs.find((cv) => cv.is_primary) ?? cvs[0];
    if (primary) setSelectedCvId(primary.id);
  }, [cvs, selectedCvId]);

  const handlePickCv = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;

      const asset = result.assets?.[0];
      if (!asset) return;

      if (asset.size && asset.size > 10 * 1024 * 1024) {
        Alert.alert("File too large", "Please pick a file under 10MB.");
        return;
      }

      const formData = new FormData();
      await appendFile(formData, "cv", {
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType ?? "application/octet-stream",
      });

      const uploaded = await uploadCvMutation.mutateAsync(formData);
      if (uploaded?.id) setSelectedCvId(uploaded.id);
      await refetchCvs();
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Failed to upload CV. Please try again.";
      Alert.alert("Upload failed", msg);
    }
  };

  const handleGenerateAI = async () => {
    setAiGenerating(true);
    try {
      const response = await apiClient.post("/ai/generate-cover-letter", {
        job_id: parsedJobId,
      });
      const raw = response.data?.data?.cover_letter;
      const generated = raw
        ? cleanCoverLetter(raw, {
            name: [user?.first_name, user?.last_name].filter(Boolean).join(" "),
          }).slice(0, COVER_LETTER_MAX)
        : "";
      if (generated) {
        setCoverLetter(generated);
        setAiDraft(raw);
      } else {
        Alert.alert("No Result", "AI couldn't generate a cover letter. Please write one manually.");
      }
    } catch (err: any) {
      if (alertIfUpgradeRequired(err)) return;
      const msg = err.response?.data?.message || "AI generation failed. Please try again or write manually.";
      Alert.alert("AI Unavailable", msg);
    } finally {
      setAiGenerating(false);
    }
  };

  const steps: Step[] = questions.length
    ? ["cv", "questions", "cover-letter", "review"]
    : ["cv", "cover-letter", "review"];
  const currentIndex = steps.indexOf(step);

  const goNext = () => {
    if (step === "questions" && !checkAnswers()) return;
    setStep(steps[currentIndex + 1]);
  };

  const handlePickDocuments = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "image/jpeg", "image/png"],
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const picked = (result.assets ?? [])
        .filter((a) => !a.size || a.size <= 10 * 1024 * 1024)
        .map((a) => ({ uri: a.uri, name: a.name, type: a.mimeType ?? "application/octet-stream", size: a.size ?? undefined }));
      setDocuments((d) => [...d, ...picked].slice(0, 5));
    } catch {
      Alert.alert("Couldn't add files", "Please try again.");
    }
  };

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitError(null);
    if (questions.length && !checkAnswers()) {
      setStep("questions");
      return;
    }
    try {
      if (documents.length > 0) {
        // Multipart path — include supporting documents.
        setSubmitting(true);
        const fd = new FormData();
        fd.append("job_id", String(parsedJobId));
        if (selectedCvId) fd.append("cv_id", String(selectedCvId));
        if (coverLetter) fd.append("cover_letter", coverLetter);
        fd.append("notice_period", noticePeriod);
        fd.append("remote_work_preference", remotePreference);
        fd.append("data_processing_consent", "1");
        if (questions.length) {
          for (const [id, value] of Object.entries(answersPayload())) {
            if (Array.isArray(value) && value.length) {
              value.forEach((v) => fd.append(`answers[${id}][]`, v));
            } else {
              fd.append(`answers[${id}]`, Array.isArray(value) ? "" : value);
            }
          }
        }
        for (const d of documents) {
          await appendFile(fd, "documents[]", d);
        }
        await applicationsApi.applyWithFiles(fd);
      } else {
        await applyMutation.mutateAsync({
          job_id: parsedJobId,
          cv_id: selectedCvId,
          cover_letter: coverLetter || undefined,
          answers: questions.length ? answersPayload() : undefined,
          notice_period: noticePeriod,
          remote_work_preference: remotePreference,
          data_processing_consent: true,
        });
      }
      setSubmitted(true);
    } catch (err: any) {
      // Screening errors come back keyed `answers.<question id>`.
      const fieldErrors = validationErrors(err);
      const forAnswers = Object.fromEntries(
        Object.entries(fieldErrors)
          .filter(([key]) => key.startsWith("answers."))
          .map(([key, msg]) => [key.slice("answers.".length), msg]),
      );
      if (Object.keys(forAnswers).length) {
        setAnswerErrors(forAnswers);
        setStep("questions");
      }
      const msg = err?.response?.data?.message || "Failed to submit application. Please try again.";
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Bad/missing jobId (e.g. malformed deep link) would otherwise leave the
  // screen stuck with no job and no error.
  if (!Number.isFinite(parsedJobId)) {
    return (
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <EmptyState
          icon="alert-circle-outline"
          title="Job not found"
          description="This link is invalid or has expired."
          actionTitle="Browse jobs"
          onAction={() => router.replace("/(candidate)/(tabs)")}
        />
      </View>
    );
  }

  if (jobLoading) {
    return (
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <LoadingSpinner fullScreen />
      </View>
    );
  }

  // Already applied screen
  if (job?.has_applied && !submitted) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}
      >
        <StatusDisc colors={gradients.featured}>
          <Ionicons name="information-circle" size={44} color="#FFFFFF" />
        </StatusDisc>
        <Text style={{ fontSize: 24, fontWeight: "800", color: colors.ink.DEFAULT, textAlign: "center" }}>
          Already Applied
        </Text>
        <Text style={{ fontSize: 15, color: "#6B7F94", textAlign: "center", marginTop: 8, lineHeight: 22 }}>
          You have already submitted an application for {job.title} at {job.company.name}.
        </Text>
        <Button
          title="Go Back"
          size="lg"
          className="mt-7 w-full max-w-[320px]"
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/(candidate)/(tabs)");
          }}
        />
        <TouchableOpacity
          style={{ marginTop: 16 }}
          onPress={() => router.replace("/(candidate)/(tabs)/my-jobs?view=applied")}
        >
          <Text style={{ color: colors.violet.DEFAULT, fontSize: 14, fontWeight: "700" }}>View My Applications</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // The employer takes applications by email or on their own site (e.g. an
  // old deep link straight to this form): send the candidate there instead.
  if (job?.apply_route && job.apply_route.kind !== "in_app" && !submitted) {
    const route = job.apply_route;
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}
      >
        <StatusDisc colors={gradients.logo}>
          <Ionicons name={route.kind === "email" ? "mail" : "open-outline"} size={38} color="#FFFFFF" />
        </StatusDisc>
        <Text style={{ fontSize: 24, fontWeight: "800", color: colors.ink.DEFAULT, textAlign: "center" }}>
          Apply with the employer
        </Text>
        <Text style={{ fontSize: 15, color: "#6B7F94", textAlign: "center", marginTop: 8, lineHeight: 22 }}>
          {route.kind === "instructions"
            ? route.instructions || "Follow the application instructions in the job description."
            : `${job.company.name} takes applications for this job ${route.kind === "email" ? "by email" : "on their own website"}.`}
        </Text>
        {route.kind !== "instructions" && (
          <View style={{ width: "100%", maxWidth: 320, marginTop: 28 }}>
            <Button title={applyButtonTitle(job)} onPress={() => openOutsideApply(job)} />
          </View>
        )}
        <TouchableOpacity
          style={{ marginTop: 16, minHeight: 44, justifyContent: "center" }}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/(candidate)/(tabs)");
          }}
        >
          <Text style={{ color: colors.violet.DEFAULT, fontSize: 14, fontWeight: "700" }}>Back to job</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // Success screen
  if (submitted) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}
      >
        <StatusDisc colors={["#22C55E", "#22C55E"]}>
          <Ionicons name="checkmark-circle" size={46} color="#FFFFFF" />
        </StatusDisc>
        <Text style={{ fontSize: 26, fontWeight: "800", color: colors.ink.DEFAULT, textAlign: "center" }}>
          Application Submitted!
        </Text>
        <Text style={{ fontSize: 15, color: "#6B7F94", textAlign: "center", marginTop: 8, lineHeight: 22 }}>
          Your application for {job?.title} at {job?.company.name} has been sent successfully.
        </Text>
        <Button title="Done" size="lg" className="mt-7 w-full max-w-[320px]" onPress={() => router.back()} />
        <TouchableOpacity
          style={{ marginTop: 16 }}
          onPress={() => router.replace("/(candidate)/(tabs)/my-jobs?view=applied")}
        >
          <Text style={{ color: colors.violet.DEFAULT, fontSize: 14, fontWeight: "700" }}>View My Applications</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      <StatusBar style="light" />
      {/* Header */}
      <GradientHero radius={28} style={{ marginTop: -insets.top, paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 20 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <TouchableOpacity
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/(candidate)/(tabs)");
            }}
            accessibilityRole="button"
            accessibilityLabel="Close"
            className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20"
          >
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={{ fontSize: 18, fontWeight: "800", color: "#FFFFFF" }}>Apply</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Job info header */}
        {job && (
          <View className="mt-5 flex-row items-center">
            <View className="mr-3 h-12 w-12 items-center justify-center rounded-2xl bg-white">
              <Text className="text-sm font-bold text-primary">
                {job.company.name.slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-white" numberOfLines={1}>
                {job.title}
              </Text>
              <Text className="text-xs text-white/70" numberOfLines={1}>{job.company.name}</Text>
            </View>
          </View>
        )}

        {/* Progress bar */}
        <View className="mt-5 flex-row">
          {steps.map((s, i) => (
            <View key={s} className="mr-2 flex-1">
              <View
                className={`h-1.5 rounded-full ${
                  i <= currentIndex ? "bg-white" : "bg-white/20"
                }`}
              />
            </View>
          ))}
        </View>
      </GradientHero>

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {/* Step: Select CV */}
        {step === "cv" && (
          <View className="pt-6">
            <Text className="text-xl font-extrabold text-ink">
              Select your CV
            </Text>
            <Text className="mt-1 text-sm text-ink-muted">
              Choose which resume to send with your application.
            </Text>

            {cvsLoading ? (
              <View className="mt-6 items-center">
                <ActivityIndicator color={colors.primary.DEFAULT} />
              </View>
            ) : !cvs || cvs.length === 0 ? (
              <Card className="mt-4 items-center border-2 border-dashed border-violet/30 bg-violet-light">
                <Ionicons name="document-outline" size={32} color={colors.violet.DEFAULT} />
                <Text className="mt-2 text-sm font-semibold text-ink">
                  No CV uploaded yet
                </Text>
                <Text className="mt-1 text-center text-xs text-ink-muted">
                  Upload a PDF or Word document (max 10MB) to apply.
                </Text>
              </Card>
            ) : (
              cvs.map((cv) => {
                const selected = selectedCvId === cv.id;
                return (
                  <TouchableOpacity
                    key={cv.id}
                    activeOpacity={0.8}
                    onPress={() => setSelectedCvId(cv.id)}
                    className={`mt-3 rounded-2xl border-2 p-4 ${
                      selected
                        ? "border-violet bg-violet-light"
                        : "border-border bg-white"
                    }`}
                  >
                    <View className="flex-row items-center">
                      <LinearGradient
                        colors={gradients.cta}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{ width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" }}
                      >
                        <Ionicons name="document-text" size={20} color="#FFFFFF" />
                      </LinearGradient>
                      <View className="ml-3 flex-1">
                        <Text
                          className="text-sm font-semibold text-ink"
                          numberOfLines={1}
                        >
                          {displayFilename(cv.filename)}
                        </Text>
                        <Text className="text-xs text-ink-muted">
                          {cv.is_primary ? "Primary CV · " : ""}
                          {formatFileSize(cv.file_size)}
                        </Text>
                      </View>
                      <Ionicons
                        name={selected ? "checkmark-circle" : "ellipse-outline"}
                        size={22}
                        color={selected ? colors.violet.DEFAULT : colors.borderStrong}
                      />
                    </View>
                  </TouchableOpacity>
                );
              })
            )}

            <TouchableOpacity
              className="mt-4 flex-row items-center justify-center rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 py-4"
              onPress={handlePickCv}
              disabled={uploadCvMutation.isPending}
              style={{ opacity: uploadCvMutation.isPending ? 0.6 : 1 }}
            >
              {uploadCvMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary.DEFAULT} />
              ) : (
                <Ionicons name="cloud-upload-outline" size={18} color="#0064EC" />
              )}
              <Text className="ml-2 text-sm font-medium text-primary">
                {uploadCvMutation.isPending
                  ? "Uploading..."
                  : cvs && cvs.length > 0
                  ? "Upload a different CV"
                  : "Upload your CV"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Step: Employer's screening questions */}
        {step === "questions" && (
          <View className="pt-6">
            <Text className="text-xl font-extrabold text-ink">
              Application Questions
            </Text>
            <Text className="mt-1 text-sm text-ink-muted">
              {job?.company.name} asks every applicant these. Questions marked * are required.
            </Text>
            {questions.map((q) => (
              <ScreeningQuestionField
                key={q.id}
                question={q}
                value={answers[q.id]}
                onChange={(v) => setAnswer(q.id, v)}
                error={answerErrors[q.id]}
              />
            ))}
          </View>
        )}

        {/* Step: Cover Letter */}
        {step === "cover-letter" && (
          <View className="pt-6">
            <Text className="text-xl font-extrabold text-ink">
              Cover Letter
            </Text>
            <Text className="mt-1 text-sm text-ink-muted">
              Optional — add a personalized message to stand out.
            </Text>

            <TextInput
              className="mt-4 min-h-[200px] rounded-2xl border border-border bg-background p-4 text-sm text-ink"
              // Long letters scroll inside the field instead of pushing the
              // caret under the keyboard.
              style={{ maxHeight: Math.max(200, windowHeight * 0.4) }}
              multiline
              textAlignVertical="top"
              placeholder="Write your cover letter here... Explain why you're a great fit for this role."
              placeholderTextColor="#9CA3AF"
              value={coverLetter}
              onChangeText={setCoverLetter}
              maxLength={COVER_LETTER_MAX}
            />
            {aiDraft ? <ReportAiContent feature="cover_letter" content={aiDraft} /> : null}

            {/* Letters saved in Profile → Cover letters */}
            {savedLetters && savedLetters.length > 0 && (
              <View className="mt-4">
                <Text className="mb-2 text-sm font-medium text-ink">Use a saved letter</Text>
                <View className="flex-row flex-wrap gap-2">
                  {savedLetters.map((letter) => {
                    const active = coverLetter === letter.content;
                    return (
                      <TouchableOpacity
                        key={letter.id}
                        className={`max-w-full flex-row items-center rounded-full border px-3 py-2 ${
                          active ? "border-primary bg-primary-light" : "border-border bg-white"
                        }`}
                        onPress={() => setCoverLetter(letter.content.slice(0, COVER_LETTER_MAX))}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                      >
                        {letter.is_default && (
                          <Ionicons name="star" size={12} color="#0064EC" style={{ marginRight: 4 }} />
                        )}
                        <Text
                          className={`shrink text-sm ${active ? "font-semibold text-primary" : "text-ink-soft"}`}
                          numberOfLines={1}
                        >
                          {letter.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            <TouchableOpacity
              className="mt-3 flex-row items-center self-start rounded-full border border-violet/20 bg-violet-light px-4 py-3"
              onPress={handleGenerateAI}
              disabled={aiGenerating}
              activeOpacity={0.7}
              style={{ opacity: aiGenerating ? 0.6 : 1 }}
            >
              {aiGenerating ? (
                <ActivityIndicator size="small" color={colors.primary.DEFAULT} />
              ) : (
                <Ionicons name="sparkles" size={16} color="#0064EC" />
              )}
              <Text className="ml-2 text-sm font-semibold text-primary">
                {aiGenerating ? "Generating..." : "Generate with AI"}
              </Text>
            </TouchableOpacity>

            <Text className="mt-2 text-right text-xs text-ink-muted">
              {coverLetter.length}/{COVER_LETTER_MAX} characters
            </Text>
          </View>
        )}

        {/* Step: Review */}
        {step === "review" && (
          <View className="pt-6">
            <Text className="text-xl font-extrabold text-ink">
              Review Application
            </Text>
            <Text className="mt-1 text-sm text-ink-muted">
              Make sure everything looks good before submitting.
            </Text>

            <Card className="mt-4" variant="elevated">
              <Text className="text-xs font-semibold uppercase text-ink-muted">
                Applying to
              </Text>
              <Text className="mt-1 text-base font-semibold text-ink">
                {job?.title}
              </Text>
              <Text className="text-sm text-ink-muted">{job?.company.name}</Text>
            </Card>

            <Card className="mt-3">
              <Text className="text-xs font-semibold uppercase text-ink-muted">
                Resume
              </Text>
              <View className="mt-1 flex-row items-center">
                <Ionicons name="document-text" size={18} color="#0064EC" />
                <Text className="ml-2 flex-1 text-sm text-ink" numberOfLines={1}>
                  {(() => {
                    const sel = cvs?.find((c) => c.id === selectedCvId);
                    return sel ? displayFilename(sel.filename) : "No CV selected";
                  })()}
                </Text>
              </View>
            </Card>

            {questions.length > 0 && (
              <Card className="mt-3">
                <Text className="text-xs font-semibold uppercase text-ink-muted">
                  Application Questions
                </Text>
                <Text className="mt-1 text-sm text-ink">
                  {questions.filter((q) => isAnswered(answers[q.id])).length} of {questions.length} answered
                </Text>
                <TouchableOpacity className="mt-1 self-start" style={{ minHeight: 32, justifyContent: "center" }} onPress={() => setStep("questions")}>
                  <Text className="text-sm font-semibold text-primary">Edit answers</Text>
                </TouchableOpacity>
              </Card>
            )}

            {coverLetter.length > 0 && (
              <Card className="mt-3">
                <Text className="text-xs font-semibold uppercase text-ink-muted">
                  Cover Letter
                </Text>
                <Text className="mt-1 text-sm text-ink-muted" numberOfLines={4}>
                  {coverLetter}
                </Text>
              </Card>
            )}

            {/* Supporting documents */}
            <Card className="mt-3">
              <Text className="text-xs font-semibold uppercase text-ink-muted">
                Supporting documents (optional)
              </Text>
              {documents.map((d, i) => (
                <View key={`${d.name}-${i}`} className="mt-2 flex-row items-center">
                  <Ionicons name="attach-outline" size={18} color="#0064EC" />
                  <Text className="ml-2 flex-1 text-sm text-ink" numberOfLines={1}>{displayFilename(d.name)}</Text>
                  <TouchableOpacity onPress={() => setDocuments((arr) => arr.filter((_, idx) => idx !== i))}>
                    <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity className="mt-3 flex-row items-center self-start" onPress={handlePickDocuments}>
                <Ionicons name="add-circle-outline" size={18} color="#0064EC" />
                <Text className="ml-1.5 text-sm font-semibold text-primary">
                  {documents.length ? "Add more" : "Add portfolio / documents"}
                </Text>
              </TouchableOpacity>
            </Card>

            {/* Additional information + consent (required, as on the web form) */}
            <Card className="mt-3">
              <Text className="text-xs font-semibold uppercase text-ink-muted">
                Additional information
              </Text>
              <Text className="mt-3 text-sm font-medium text-ink">
                Notice period <Text className="text-red-600">*</Text>
              </Text>
              <ChipSelect
                options={NOTICE_PERIODS}
                value={noticePeriod ? [noticePeriod] : []}
                onChange={(next) => setNoticePeriod(next[0] ?? "")}
                multiple={false}
              />
              <Text className="mt-3 text-sm font-medium text-ink">
                Remote work preference <Text className="text-red-600">*</Text>
              </Text>
              <ChipSelect
                options={REMOTE_PREFERENCES}
                value={remotePreference ? [remotePreference] : []}
                onChange={(next) => setRemotePreference(next[0] ?? "")}
                multiple={false}
              />
            </Card>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setConsent((c) => !c)}
              className="mt-3 flex-row items-start rounded-2xl border border-border bg-white p-4"
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consent }}
            >
              <Ionicons
                name={consent ? "checkbox" : "square-outline"}
                size={22}
                color={consent ? "#0064EC" : "#9CA3AF"}
              />
              <Text className="ml-3 flex-1 text-sm leading-5 text-ink">
                I agree that {job?.company.name ?? "the employer"} and ContinentJobs may process the
                information in this application to assess it, including an automated match score
                from our AI partner {config.AI_MATCHING_PROVIDER}.{" "}
                <Text className="text-red-600">*</Text>
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Error message */}
      {submitError && (
        <View style={{ marginHorizontal: 16, marginBottom: 8, backgroundColor: "#FEF2F2", borderRadius: 12, padding: 14, flexDirection: "row", alignItems: "center" }}>
          <Ionicons name="alert-circle" size={20} color="#DC2626" />
          <Text style={{ marginLeft: 8, flex: 1, fontSize: 14, color: "#DC2626", fontWeight: "500" }}>
            {submitError}
          </Text>
          <TouchableOpacity onPress={() => setSubmitError(null)}>
            <Ionicons name="close" size={18} color="#DC2626" />
          </TouchableOpacity>
        </View>
      )}

      {/* Bottom navigation — stacked, kept above the system nav and the keyboard */}
      <StickyFooter style={{ paddingTop: 16 }}>
        <View style={{ alignSelf: "center", width: "100%", maxWidth: 480, gap: 10 }}>
          {currentIndex < steps.length - 1 ? (
            <Button
              title="Continue"
              disabled={step === "cv" && !selectedCvId}
              onPress={goNext}
            />
          ) : (
            <Button
              title="Submit Application"
              disabled={!selectedCvId || !additionalComplete}
              loading={applyMutation.isPending || submitting}
              onPress={handleSubmit}
            />
          )}
          {currentIndex > 0 && (
            <Button
              title="Back"
              variant="outline"
              onPress={() => setStep(steps[currentIndex - 1])}
            />
          )}
        </View>
      </StickyFooter>
    </KeyboardAvoidingView>
  );
}

/** Big gradient disc for the full-screen status states. */
function StatusDisc({
  colors: stops,
  children,
}: {
  colors: readonly [string, string, ...string[]];
  children: React.ReactNode;
}) {
  return (
    <View style={[{ width: 112, height: 112, borderRadius: 56, alignItems: "center", justifyContent: "center", marginBottom: 24, backgroundColor: "rgba(124,58,237,0.08)" }]}>
      <LinearGradient
        colors={stops}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[{ width: 84, height: 84, borderRadius: 42, alignItems: "center", justifyContent: "center" }, shadows.brand]}
      >
        {children}
      </LinearGradient>
    </View>
  );
}
