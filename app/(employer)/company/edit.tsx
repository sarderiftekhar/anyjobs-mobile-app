import { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Input, Button, LoadingSpinner, EmptyState } from "../../../src/components/ui";
import { useCompany, useUpdateCompany } from "../../../src/hooks/useCompany";
import type { UpdateCompanyPayload } from "../../../src/types/company";
import { KEYBOARD_BEHAVIOR } from "../../../src/lib/keyboard";

export default function CompanyEditScreen() {
  const insets = useSafeAreaInsets();
  const { data: company, isLoading, isError, refetch } = useCompany();
  const update = useUpdateCompany();

  const [form, setForm] = useState<UpdateCompanyPayload>({});

  useEffect(() => {
    if (company) {
      setForm({
        name: company.name,
        tagline: company.tagline,
        description: company.description,
        size: company.size,
        industry: company.industry,
        website: company.website,
        founded_year: company.founded_year,
      });
    }
  }, [company]);

  const set = <K extends keyof UpdateCompanyPayload>(
    k: K,
    v: UpdateCompanyPayload[K]
  ) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    try {
      await update.mutateAsync(form);
      Alert.alert("Saved", "Company profile updated.");
      router.back();
    } catch {
      Alert.alert("Error", "Could not save company profile.");
    }
  };

  return (
    // Lifts the form above the keyboard so the lower fields and the submit
    // button can be scrolled into view; drag the form to dismiss the keyboard
    // (number pads have no return key).
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} className="flex-1">
    <ScrollView
      keyboardDismissMode="on-drag"
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top,
        paddingBottom: insets.bottom + 32,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="flex-row items-center px-4 py-3">
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1A2230" />
        </TouchableOpacity>
        <Text className="ml-4 text-lg font-semibold text-ink">
          Edit Company
        </Text>
      </View>

      {isLoading ? (
        <LoadingSpinner />
      ) : isError ? (
        // Without this, a failed load left a blank form the user could
        // "save", wiping their company profile with empty values.
        <EmptyState
          icon="alert-circle-outline"
          title="Couldn't load company"
          description="Check your connection and try again."
          actionTitle="Retry"
          onAction={() => refetch()}
        />
      ) : (
        <View className="px-4">
          <Input
            label="Company name"
            value={form.name ?? ""}
            onChangeText={(t) => set("name", t)}
            placeholder="Acme Inc."
          />
          <Input
            label="Tagline"
            value={form.tagline ?? ""}
            onChangeText={(t) => set("tagline", t)}
            placeholder="Short one-liner about your company"
          />
          <Input
            label="Description"
            value={form.description ?? ""}
            onChangeText={(t) => set("description", t)}
            placeholder="Tell candidates what you do"
            multiline
            numberOfLines={4}
            style={{ minHeight: 100, textAlignVertical: "top" }}
          />
          <Input
            label="Industry"
            value={form.industry ?? ""}
            onChangeText={(t) => set("industry", t)}
            placeholder="e.g. Software, Retail"
          />
          <Input
            label="Company size"
            value={form.size ?? ""}
            onChangeText={(t) => set("size", t)}
            placeholder="e.g. 11-50"
          />
          <Input
            label="Website"
            value={form.website ?? ""}
            onChangeText={(t) => set("website", t)}
            placeholder="https://"
            autoCapitalize="none"
            keyboardType="url"
          />
          <Input
            label="Founded year"
            value={form.founded_year ? String(form.founded_year) : ""}
            onChangeText={(t) =>
              set("founded_year", t ? Number(t.replace(/\D/g, "")) : undefined)
            }
            placeholder="2019"
            keyboardType="number-pad"
          />

          <Button
            title="Save changes"
            onPress={submit}
            loading={update.isPending}
            className="mt-4"
          />
        </View>
      )}
    </ScrollView>
    </KeyboardAvoidingView>
  );
}
