import { Platform } from "react-native";

/**
 * KeyboardAvoidingView behaviour used across the app.
 *
 * iOS needs "padding". Android leaves it undefined because the window itself
 * resizes for the keyboard (the default softwareKeyboardLayoutMode "resize");
 * adding "height"/"padding" there as well shrinks the content twice.
 *
 * Footers that must stay above the keyboard should sit in normal layout flow
 * below a flex-1 ScrollView, not `absolute bottom-0`: an absolutely
 * positioned child ignores the padding KeyboardAvoidingView adds.
 */
export const KEYBOARD_BEHAVIOR = Platform.OS === "ios" ? ("padding" as const) : undefined;
