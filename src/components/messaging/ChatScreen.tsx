import { useState, useRef, useEffect, useMemo } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../theme/colors";
import { shadows } from "../../theme/shadows";
import {
  View, Text, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Alert, Pressable, Keyboard,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { messagesApi } from "../../api/messages";
import { useAuthStore } from "../../stores/authStore";
import { Avatar } from "../ui/Avatar";
import type { Message } from "../../types/message";
import { format } from "date-fns";
import { safetyApi } from "../../api/safety";
import { ReportSheet } from "../safety/ReportSheet";
import { USER_REPORT_REASONS } from "../safety/useUserSafety";
import { KEYBOARD_BEHAVIOR } from "../../lib/keyboard";
import { MorphPill } from "../ui/MorphPill";

interface ChatScreenProps {
  conversationId: number;
}

function MessageBubble({
  message,
  isOwn,
  onLongPress,
}: {
  message: Message;
  isOwn: boolean;
  /** Other people's messages: long-press to report (Play UGC policy). */
  onLongPress?: () => void;
}) {
  return (
    <Pressable
      onLongPress={onLongPress}
      delayLongPress={350}
      disabled={!onLongPress}
      accessibilityHint={onLongPress ? "Long press to report this message" : undefined}
      className={`mb-2 max-w-[80%] ${isOwn ? "self-end" : "self-start"}`}
    >
      {isOwn ? (
        <LinearGradient
          colors={gradients.cta}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            { borderRadius: 20, borderBottomRightRadius: 6, paddingHorizontal: 16, paddingVertical: 10 },
            shadows.brand,
          ]}
        >
          <Text className="text-sm leading-5 text-white">{message.text}</Text>
        </LinearGradient>
      ) : (
        <View className="rounded-[20px] rounded-bl-md border border-border bg-white px-4 py-2.5" style={shadows.card}>
          <Text className="text-sm leading-5 text-ink">{message.text}</Text>
        </View>
      )}
      <View className={`mt-1 flex-row items-center gap-1 px-1 ${isOwn ? "justify-end" : ""}`}>
        <Text className="text-[10px] text-ink-muted">
          {format(new Date(message.sent_at), "h:mm a")}
        </Text>
        {isOwn && (
          <Ionicons
            name={message.read ? "checkmark-done" : "checkmark"}
            size={12}
            color={message.read ? colors.violet.DEFAULT : colors.borderStrong}
          />
        )}
      </View>
    </Pressable>
  );
}

export function ChatScreenComponent({ conversationId }: ChatScreenProps) {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const flatListRef = useRef<FlatList>(null);
  const [text, setText] = useState("");
  const [reportingId, setReportingId] = useState<number | null>(null);

  const { data } = useQuery({
    queryKey: ["messages", conversationId],
    queryFn: () => messagesApi.getMessages(conversationId).then((r) => r.data),
    // Poll every 5s for new messages, but stop if the conversation can't load.
    refetchInterval: (query) => (query.state.status === "error" ? false : 5000),
  });

  // The list is `inverted`, so it needs newest-first: item 0 renders at the
  // bottom, next to the input. Sort explicitly rather than trusting API order.
  const messages = useMemo(
    () =>
      [...(data?.data ?? [])].sort(
        (a, b) =>
          new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime() || b.id - a.id
      ),
    [data]
  );

  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const sendMessage = useMutation({
    mutationFn: (messageText: string) => messagesApi.sendMessage(conversationId, messageText),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["messages", conversationId] });
      queryClient.invalidateQueries({ queryKey: ["messages", "conversations"] });
    },
    onError: (err: any, messageText) => {
      // The input is cleared optimistically on send — put the draft back so a
      // failed send isn't silently lost (unless the user already typed more).
      setText((current) => (current.trim() ? current : messageText));
      // 403: blocked (either side) — say so instead of blaming the network.
      const refused = err?.response?.status === 403 ? err.response.data?.message : null;
      Alert.alert("Message not sent", refused ?? "Please check your connection and try again.");
    },
  });

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    sendMessage.mutate(trimmed);
    setText("");
  };

  // Mark as read
  useEffect(() => {
    messagesApi.markRead(conversationId).catch(() => {});
  }, [conversationId]);

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={KEYBOARD_BEHAVIOR}
      keyboardVerticalOffset={0}
    >
      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        inverted
        renderItem={({ item }) => (
          <MessageBubble
            message={item}
            isOwn={item.sender_id === user?.id}
            onLongPress={item.sender_id === user?.id ? undefined : () => setReportingId(item.id)}
          />
        )}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
      />

      {/* Input bar */}
      <View
        className="flex-row items-end rounded-t-3xl bg-white px-3 pt-3"
        // The home-indicator inset is only needed while the keyboard is closed.
        style={[shadows.tab, { paddingBottom: keyboardOpen ? 8 : Math.max(insets.bottom, 8) }]}
      >
        <MorphPill height={46} color={colors.background} fill delay={250} style={{ flex: 1 }}>
        <View className="rounded-3xl border border-border bg-background px-4 py-2.5">
          <TextInput
            className="text-base text-ink"
            // Cap the input itself so long drafts scroll inside it instead of
            // growing over the message list.
            style={{ maxHeight: 104 }}
            placeholder="Type a message..."
            placeholderTextColor={colors.ink.muted}
            value={text}
            onChangeText={setText}
            multiline
          />
        </View>
        </MorphPill>
        <TouchableOpacity
          className="ml-2"
          onPress={handleSend}
          disabled={!text.trim()}
          accessibilityRole="button"
          accessibilityLabel="Send"
        >
          {text.trim() ? (
            <LinearGradient
              colors={gradients.cta}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" }, shadows.brand]}
            >
              <Ionicons name="send" size={18} color="#FFFFFF" />
            </LinearGradient>
          ) : (
            <View className="h-11 w-11 items-center justify-center rounded-full bg-background">
              <Ionicons name="send" size={18} color={colors.borderStrong} />
            </View>
          )}
        </TouchableOpacity>
      </View>
      <ReportSheet
        visible={reportingId !== null}
        title="Report message"
        subtitle="Reports are confidential. Our team reviews every one."
        reasons={USER_REPORT_REASONS}
        onClose={() => setReportingId(null)}
        onSubmit={async (reason, details) => {
          if (reportingId === null) return;
          await safetyApi.reportMessage(reportingId, reason, details || undefined);
          setReportingId(null);
          Alert.alert("Thanks for reporting", "Our team will review this message.");
        }}
      />
    </KeyboardAvoidingView>
  );
}
