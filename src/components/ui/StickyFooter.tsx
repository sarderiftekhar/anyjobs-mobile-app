import { View, type ViewProps } from "react-native";
import { useBottomBarPadding } from "../../hooks/useBottomBarPadding";
import { useKeyboardVisible } from "../../hooks/useKeyboardVisible";

/**
 * Bar of actions (Save, Continue/Back) at the bottom of a form screen.
 *
 * Render it as the last child of a flex-1 KeyboardAvoidingView, after a
 * ScrollView, so it sits in normal layout flow and rides up with the
 * keyboard. (An `absolute bottom-0` bar ignores KeyboardAvoidingView padding
 * and stays hidden behind the keyboard.)
 */
export function StickyFooter({ className, style, children, ...props }: ViewProps) {
  const padding = useBottomBarPadding();
  const keyboardOpen = useKeyboardVisible();
  return (
    <View
      className={`border-t border-border bg-surface px-4 pt-3 ${className ?? ""}`}
      // The home-indicator inset is only needed while the keyboard is closed.
      style={[{ paddingBottom: keyboardOpen ? 12 : padding }, style]}
      {...props}
    >
      {children}
    </View>
  );
}
