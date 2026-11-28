import { Keyboard, KeyboardAvoidingView, Modal, Pressable, ScrollView, View } from "react-native";
import { KEYBOARD_BEHAVIOR } from "../../lib/keyboard";

/**
 * Centred dialog (Modal) for short forms such as "Cancel interview".
 *
 * - Rides up with the keyboard, and scrolls if it still doesn't fit, so its
 *   buttons never end up hidden behind the keyboard on small phones.
 * - Tapping the dimmed backdrop closes the keyboard (a multiline field's
 *   Return key adds a new line instead).
 * - Capped in width so it stays a dialog on tablets.
 */
export function KeyboardDialog({
  visible,
  onRequestClose,
  children,
}: {
  visible: boolean;
  onRequestClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onRequestClose}>
      <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} className="flex-1">
        <Pressable className="flex-1 bg-black/40" onPress={Keyboard.dismiss} accessible={false}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }}
            keyboardShouldPersistTaps="handled"
          >
            <View className="w-full self-center rounded-2xl bg-surface p-5" style={{ maxWidth: 480 }}>
              {children}
            </View>
          </ScrollView>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
