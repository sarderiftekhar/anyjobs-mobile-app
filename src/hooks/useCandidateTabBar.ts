import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Height of the candidate tab bar above the bottom inset. */
export const CANDIDATE_TAB_BAR_BASE_HEIGHT = 72;

/**
 * Geometry of the candidate tab bar. The bar floats over the screens
 * (position: absolute, rounded top corners), so every tab screen must pad its
 * scroll content by `height` or the last items sit underneath it.
 */
export function useCandidateTabBar() {
  const insets = useSafeAreaInsets();
  // Lift the tab bar above the Android gesture/nav bar. Add a small Android
  // floor because on some devices useSafeAreaInsets returns 0 for the bottom
  // even when system nav is present.
  const bottomInset = insets.bottom + (Platform.OS === "android" ? 12 : 0);
  return {
    bottomInset,
    /** Total height the bar covers at the bottom of the screen. */
    height: CANDIDATE_TAB_BAR_BASE_HEIGHT + bottomInset,
  };
}
