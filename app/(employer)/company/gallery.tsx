import { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Button, LoadingSpinner, EmptyState, SectionCard } from "../../../src/components/ui";
import { ScreenHeader } from "../../../src/components/form";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../../src/theme/colors";
import { shadows } from "../../../src/theme/shadows";
import {
  useCompany,
  useCompanyGallery,
  useDeleteGalleryImage,
  useReorderGallery,
  useUploadBanner,
  useUploadGalleryImage,
  useUploadLogo,
} from "../../../src/hooks/useCompany";
import type { CompanyGalleryImage } from "../../../src/types/company";
import { appendFile } from "../../../src/lib/formFile";

// Launch the OS photo library and return the chosen asset (or null if the user
// cancels / denies permission).
async function pickImageAsset(): Promise<ImagePicker.ImagePickerAsset | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      "Photo access needed",
      "Allow photo library access in Settings to upload images."
    );
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    quality: 0.8,
  });
  if (result.canceled || !result.assets?.length) return null;
  return result.assets[0];
}

// Build a multipart payload from a picked asset. Backend field names:
// logo -> "logo", banner -> "banner", gallery -> "image".
async function assetToFormData(
  asset: ImagePicker.ImagePickerAsset,
  field: "logo" | "banner" | "image"
): Promise<FormData> {
  const name = asset.fileName ?? asset.uri.split("/").pop() ?? `${field}.jpg`;
  const type = asset.mimeType ?? "image/jpeg";
  const form = new FormData();
  await appendFile(form, field, { uri: asset.uri, name, type });
  return form;
}

export default function CompanyGalleryScreen() {
  const insets = useSafeAreaInsets();
  const { data: company } = useCompany();
  const { data: gallery, isLoading } = useCompanyGallery();

  const uploadLogo = useUploadLogo();
  const uploadBanner = useUploadBanner();
  const uploadImage = useUploadGalleryImage();
  const deleteImage = useDeleteGalleryImage();
  const reorder = useReorderGallery();

  // Local order state so up/down buttons are snappy; persists on "Save order".
  const [localOrder, setLocalOrder] = useState<CompanyGalleryImage[] | null>(
    null
  );
  const items = useMemo<CompanyGalleryImage[]>(
    () => localOrder ?? gallery ?? [],
    [localOrder, gallery]
  );

  const handleUpload = async (target: "logo" | "banner" | "gallery") => {
    const asset = await pickImageAsset();
    if (!asset) return;
    try {
      if (target === "logo") {
        await uploadLogo.mutateAsync(await assetToFormData(asset, "logo"));
      } else if (target === "banner") {
        await uploadBanner.mutateAsync(await assetToFormData(asset, "banner"));
      } else {
        await uploadImage.mutateAsync(await assetToFormData(asset, "image"));
      }
    } catch {
      Alert.alert("Upload failed", "Could not upload the image. Please try again.");
    }
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = [...items];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setLocalOrder(next);
  };

  const saveOrder = async () => {
    if (!localOrder) return;
    try {
      await reorder.mutateAsync(localOrder.map((i) => i.id));
      setLocalOrder(null);
      Alert.alert("Saved", "Gallery order updated.");
    } catch {
      Alert.alert("Error", "Could not save order.");
    }
  };

  const remove = (id: number | string) => {
    Alert.alert("Delete image?", undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteImage.mutate(id),
      },
    ]);
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top,
        paddingBottom: insets.bottom + 32,
      }}
    >
      <ScreenHeader title="Gallery & Images" />

      {/* Logo */}
      <SectionCard title="Logo" icon="business-outline" className="mx-4 mt-5">
        <View className="flex-row items-center">
          <View className="h-20 w-20 overflow-hidden rounded-2xl border-2 border-violet-light bg-background">
            {company?.logo_url ? (
              <Image
                source={{ uri: company.logo_url }}
                style={{ width: "100%", height: "100%" }}
              />
            ) : (
              <View className="flex-1 items-center justify-center">
                <Ionicons name="image-outline" size={28} color={colors.violet.soft} />
              </View>
            )}
          </View>
          <View className="ml-4 flex-1">
            <Button
              title="Change logo"
              variant="secondary"
              size="sm"
              icon={<Ionicons name="cloud-upload-outline" size={16} color={colors.primary.DEFAULT} />}
              onPress={() => handleUpload("logo")}
              loading={uploadLogo.isPending}
            />
          </View>
        </View>
      </SectionCard>

      {/* Banner */}
      <SectionCard title="Banner" icon="image-outline" className="mx-4 mt-4">
        <View className="mb-3 h-28 w-full overflow-hidden rounded-2xl bg-background">
          {company?.banner_url ? (
            <Image
              source={{ uri: company.banner_url }}
              style={{ width: "100%", height: "100%" }}
            />
          ) : (
            <View className="flex-1 items-center justify-center">
              <Ionicons name="image-outline" size={28} color={colors.violet.soft} />
            </View>
          )}
        </View>
        <Button
          title="Change banner"
          variant="secondary"
          size="sm"
          icon={<Ionicons name="cloud-upload-outline" size={16} color={colors.primary.DEFAULT} />}
          onPress={() => handleUpload("banner")}
          loading={uploadBanner.isPending}
        />
      </SectionCard>

      {/* Gallery grid */}
      <View className="mx-4 mt-6 flex-row items-center justify-between">
        <Text className="text-lg font-extrabold text-ink" style={{ letterSpacing: -0.3 }}>
          Gallery
        </Text>
        <TouchableOpacity
          onPress={() => handleUpload("gallery")}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Add image"
        >
          <LinearGradient
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" }, shadows.brand]}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState
          icon="images-outline"
          title="No images yet"
          description="Upload photos of your workspace, team and events."
        />
      ) : (
        <View className="mx-4 mt-2">
          {items.map((img, i) => (
            <View
              key={img.id}
              className="mb-3 flex-row items-center rounded-2xl border border-border bg-white p-2"
              style={shadows.card}
            >
              <Image
                source={{ uri: img.url }}
                style={{ width: 72, height: 72, borderRadius: 14 }}
              />
              <View className="ml-3 flex-1">
                <Text className="text-xs text-ink-muted" numberOfLines={2}>
                  {img.caption ?? `Image ${i + 1}`}
                </Text>
              </View>
              <TouchableOpacity
                className="ml-1 h-9 w-9 items-center justify-center rounded-full bg-primary/10"
                onPress={() => move(i, -1)}
                disabled={i === 0}
                style={{ opacity: i === 0 ? 0.4 : 1 }}
              >
                <Ionicons name="arrow-up" size={18} color={colors.primary.DEFAULT} />
              </TouchableOpacity>
              <TouchableOpacity
                className="ml-1 h-9 w-9 items-center justify-center rounded-full bg-primary/10"
                onPress={() => move(i, 1)}
                disabled={i === items.length - 1}
                style={{ opacity: i === items.length - 1 ? 0.4 : 1 }}
              >
                <Ionicons name="arrow-down" size={18} color={colors.primary.DEFAULT} />
              </TouchableOpacity>
              <TouchableOpacity
                className="ml-1 h-9 w-9 items-center justify-center rounded-full bg-danger/10"
                onPress={() => remove(img.id)}
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </TouchableOpacity>
            </View>
          ))}

          {localOrder && (
            <Button
              title="Save order"
              onPress={saveOrder}
              loading={reorder.isPending}
              className="mt-2"
            />
          )}
        </View>
      )}

      {uploadImage.isPending && (
        <Text className="mt-3 text-center text-xs text-ink-muted">
          Uploading…
        </Text>
      )}
    </ScrollView>
  );
}
