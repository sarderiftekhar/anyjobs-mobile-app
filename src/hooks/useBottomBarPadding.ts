import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Bottom padding for a bar pinned to the bottom of a screen (Apply, Save,
 * Continue/Back). Clears the home indicator / gesture bar plus a small gap.
 *
 * Android gets the same small floor as the tab bar because some devices
 * report a bottom inset of 0 even when the system navigation bar is present.
 */
export function useBottomBarPadding(gap = 12) {
  const insets = useSafeAreaInsets();
  return insets.bottom + (Platform.OS === "android" ? 12 : 0) + gap;
}
