import { Alert, Platform, type AlertButton } from "react-native";

/**
 * React Native Web's Alert.alert is a no-op, so in the web preview every
 * confirmation ("Shortlist applicant?", "Delete job?") and every error
 * message silently does nothing. Map it to the browser's own dialogs.
 * iOS and Android keep the native Alert.
 */
if (Platform.OS === "web" && typeof window !== "undefined") {
  Alert.alert = (title: string, message?: string, buttons?: AlertButton[]) => {
    const text = [title, message].filter(Boolean).join("\n\n");
    const list = buttons ?? [];
    if (list.length <= 1) {
      window.alert(text);
      list[0]?.onPress?.();
      return;
    }
    const cancel = list.find((b) => b.style === "cancel");
    const confirm = [...list].reverse().find((b) => b.style !== "cancel") ?? list[list.length - 1];
    if (window.confirm(text)) confirm?.onPress?.();
    else cancel?.onPress?.();
  };
}
