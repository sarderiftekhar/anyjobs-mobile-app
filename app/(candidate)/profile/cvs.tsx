import { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { format } from "date-fns";
import { Badge, Button, Card, EmptyState, LoadingSpinner } from "../../../src/components/ui";
import { ScreenHeader } from "../../../src/components/form";
import { StickyFooter } from "../../../src/components/ui/StickyFooter";
import { useCvs, useDeleteCv, useSetPrimaryCv, useUploadCv } from "../../../src/hooks/useCvs";
import { appendFile } from "../../../src/lib/formFile";
import { openExternalUrl } from "../../../src/lib/openExternal";
import type { CvUpload } from "../../../src/types/user";
import { LinearGradient } from "expo-linear-gradient";
import { gradients } from "../../../src/theme/colors";

const MAX_CV_BYTES = 10 * 1024 * 1024;

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

/** Profile → My CVs: upload, open, set primary and delete CVs. */
export default function MyCvsScreen() {
  const insets = useSafeAreaInsets();
  const { data: cvs, isLoading, isError, refetch } = useCvs();
  const upload = useUploadCv();
  const setPrimary = useSetPrimaryCv();
  const remove = useDeleteCv();
  const [openingId, setOpeningId] = useState<number | null>(null);

  const pickAndUpload = async () => {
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
      if (asset.size && asset.size > MAX_CV_BYTES) {
        Alert.alert("File too large", "Please pick a file under 10 MB.");
        return;
      }
      const form = new FormData();
      await appendFile(form, "cv", {
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType ?? "application/octet-stream",
      });
      await upload.mutateAsync(form);
    } catch (e: any) {
      Alert.alert("Upload failed", e?.response?.data?.message ?? "Please try again.");
    }
  };

  // The list carries a signed link that expires, so fetch a fresh one first.
  const openCv = async (cv: CvUpload) => {
    setOpeningId(cv.id);
    try {
      const fresh = (await refetch()).data?.find((c) => c.id === cv.id) ?? cv;
      if (fresh.file_url) await openExternalUrl(fresh.file_url);
      else Alert.alert("Can't open this CV", "Please try again later.");
    } finally {
      setOpeningId(null);
    }
  };

  const confirmDelete = (cv: CvUpload) => {
    Alert.alert(
      "Delete CV",
      `Delete "${cv.filename}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            remove.mutate(cv.id, {
              onError: (e: any) =>
                Alert.alert("Couldn't delete", e?.response?.data?.message ?? "Please try again."),
            }),
        },
      ]
    );
  };

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="My CVs" />
      </View>

      {isLoading ? (
        <LoadingSpinner fullScreen message="Loading CVs..." />
      ) : isError ? (
        <EmptyState
          icon="alert-circle-outline"
          title="Couldn't load your CVs"
          description="Check your connection and try again."
          actionTitle="Retry"
          onAction={() => refetch()}
        />
      ) : !cvs || cvs.length === 0 ? (
        <EmptyState
          icon="document-text-outline"
          title="No CVs yet"
          description="Upload a PDF or Word document (max 10 MB). Your primary CV is picked first when you apply."
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
          <Text className="mb-3 text-sm text-ink-muted">
            Your primary CV is selected first when you apply. You can still pick another one on each application.
          </Text>
          {cvs.map((cv) => (
            <Card key={cv.id} className="mb-3" variant="elevated" animated={false}>
              <View className="flex-row items-start">
<LinearGradient
                  colors={gradients.cta}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center", marginRight: 12 }}
                >
                  <Ionicons name="document-text" size={20} color="#FFFFFF" />
                </LinearGradient>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-ink" numberOfLines={2}>
                    {cv.filename}
                  </Text>
                  <Text className="mt-0.5 text-xs text-ink-muted" numberOfLines={1}>
                    {formatSize(cv.file_size)}
                    {cv.created_at ? ` · ${format(new Date(cv.created_at), "d MMM yyyy")}` : ""}
                  </Text>
                  {cv.is_primary && (
                    <View className="mt-1.5 flex-row">
                      <Badge text="Primary" variant="primary" />
                    </View>
                  )}
                </View>
              </View>

              <View className="mt-3 flex-row flex-wrap items-center gap-x-5 gap-y-2 border-t border-gray-100 pt-3">
                <TouchableOpacity
                  className="flex-row items-center"
                  onPress={() => openCv(cv)}
                  disabled={openingId === cv.id}
                  accessibilityRole="button"
                >
                  {openingId === cv.id ? (
                    <ActivityIndicator size="small" color="#0064EC" />
                  ) : (
                    <Ionicons name="open-outline" size={16} color="#0064EC" />
                  )}
                  <Text className="ml-1 text-sm font-medium text-primary">Open</Text>
                </TouchableOpacity>
                {!cv.is_primary && (
                  <TouchableOpacity
                    className="flex-row items-center"
                    onPress={() =>
                      setPrimary.mutate(cv.id, {
                        onError: (e: any) =>
                          Alert.alert("Couldn't update", e?.response?.data?.message ?? "Please try again."),
                      })
                    }
                    disabled={setPrimary.isPending}
                    accessibilityRole="button"
                  >
                    <Ionicons name="star-outline" size={16} color="#3A4F64" />
                    <Text className="ml-1 text-sm text-ink-soft">Make primary</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  className="flex-row items-center"
                  onPress={() => confirmDelete(cv)}
                  disabled={remove.isPending}
                  accessibilityRole="button"
                >
                  <Ionicons name="trash-outline" size={16} color="#EF4444" />
                  <Text className="ml-1 text-sm text-danger">Delete</Text>
                </TouchableOpacity>
              </View>
            </Card>
          ))}
        </ScrollView>
      )}

      <StickyFooter>
        <Button
          title="Upload a CV"
          loading={upload.isPending}
          icon={<Ionicons name="cloud-upload-outline" size={18} color="#fff" />}
          onPress={pickAndUpload}
        />
      </StickyFooter>
    </View>
  );
}
