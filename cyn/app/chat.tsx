import {
  View,
  Text,
  Image,
  FlatList,
  TextInput,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { ChatBubble } from "@/components/reusables";
import { Message } from "@/types/type";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthContext";
import { getChatMessages } from "@/services/api/request";
import { getToken, SERVER_URL } from "@/utils/axios/axios";
import { io, Socket } from "socket.io-client";
import { colors } from "@/constants/theme";

const BookingChatScreen = () => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    bookingId: string;
    providerName?: string;
    serviceType?: string;
    bookingRef?: string;
    avatarUrl?: string;
  }>();

  const bookingId = params.bookingId;
  const providerName = params.providerName ?? "Provider";
  const serviceType = params.serviceType ?? "Service";
  const bookingRef = params.bookingRef ?? "";
  const avatarUrl = params.avatarUrl;

  const senderType: "customer" | "provider" =
    user?.role === "businessOwner" ? "provider" : "customer";

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const flatListRef = useRef<FlatList>(null);

  // ChatBubble puts "provider" bubbles on the right, so that style is used for
  // the viewer's own messages and "client" for the other party, whichever
  // side of the booking the viewer is on.
  const isMine = (msg: any) => {
    const sender = msg.senderId?._id ?? msg.senderId;
    if (sender && user?.id) return String(sender) === String(user.id);
    return msg.senderType === senderType;
  };

  const mapServerMessage = (msg: any): Message => ({
    id: msg._id ?? msg.id ?? String(Math.random()),
    type: msg.isSystemMessage
      ? "system"
      : isMine(msg)
        ? "provider"
        : "client",
    text: msg.message,
    time: msg.createdAt
      ? new Date(msg.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : undefined,
  });

  const loadHistory = useCallback(async () => {
    if (!bookingId) return;
    try {
      setLoading(true);
      const data = await getChatMessages(bookingId);
      const history = Array.isArray(data) ? data.map(mapServerMessage) : [];
      setMessages(history);
    } catch {
      // history unavailable — start fresh
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return;
    }
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (!bookingId) return;

    let socket: Socket;

    const connect = async () => {
      const token = await getToken();
      socket = io(SERVER_URL, {
        transports: ["websocket"],
        auth: { token },
      });

      socketRef.current = socket;

      socket.on("connect", () => {
        socket.emit("joinRoom", bookingId);
      });

      socket.on("newMessage", (msg: any) => {
        setMessages((prev) => [...prev, mapServerMessage(msg)]);
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
      });

      // The server rejects joins and sends for bookings the user is not part
      // of, and empty messages, with an "exception" event.
      socket.on("exception", (err: any) => {
        setSending(false);
        Alert.alert(
          "Message not sent",
          err?.message ?? "You don't have access to this conversation.",
        );
      });

      socket.on("connect_error", () => {
        // silently retry — socket.io handles reconnection automatically
      });
    };

    connect();

    return () => {
      if (socketRef.current) {
        socketRef.current.emit("leaveRoom", bookingId);
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [bookingId]);

  const handleSend = () => {
    const text = inputText.trim();
    if (!text || !bookingId || !user?.id) return;

    if (!socketRef.current?.connected) {
      Alert.alert("Not connected", "Reconnecting… please try again in a moment.");
      return;
    }

    setSending(true);
    setInputText("");

    // The server identifies the sender from the login token.
    const fallback = setTimeout(() => setSending(false), 10000);
    socketRef.current.emit("sendMessage", { bookingId, message: text }, () => {
      clearTimeout(fallback);
      setSending(false);
    });
  };

  const systemMessage: Message = {
    id: "__system__",
    type: "system",
    text: "Important: All booking-related communication must be done through this platform for evidence and protection. Adella will prioritize customer experience in case of disputes.",
  };

  const displayMessages: Message[] =
    messages.length > 0 && messages[0].type === "system"
      ? messages
      : [systemMessage, ...messages];

  return (
    <SafeAreaView className="flex-1 bg-[#FFF8FB]">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        {/* Header */}
        <View
          className="flex-row items-center gap-3 px-4 py-3 border-b"
          style={{ borderColor: colors.border.subtle }}
        >
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back-outline" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Image
            source={
              avatarUrl
                ? { uri: avatarUrl }
                : { uri: "https://i.pravatar.cc/100" }
            }
            className="w-10 h-10 rounded-full"
          />
          <View className="flex-1">
            <Text
              style={{ fontFamily: "Manrope_600SemiBold", color: colors.text.primary }}
              className="text-[16px]"
            >
              {providerName}
            </Text>
            <Text style={{ color: colors.text.muted }} className="text-[12px]" numberOfLines={1}>
              {bookingRef ? `${bookingRef} • ` : ""}{serviceType}
            </Text>
          </View>
        </View>

        {/* Messages */}
        {loading ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color={colors.pink[500]} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={displayMessages}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
            onContentSizeChange={() =>
              flatListRef.current?.scrollToEnd({ animated: false })
            }
            renderItem={({ item }) => (
              <ChatBubble type={item.type} text={item.text} time={item.time} />
            )}
          />
        )}

        {/* Input */}
        <View
          className="bg-white border-t px-4 py-3"
          style={{ borderColor: colors.border.subtle, paddingBottom: insets.bottom }}
        >
          <View className="flex-row items-center gap-3">
            <TextInput
              placeholder="Type a message..."
              placeholderTextColor={colors.text.muted}
              style={{ backgroundColor: colors.surface.subtle, fontFamily: "Manrope_400Regular" }}
              className="flex-1 rounded-full px-4 py-3 text-[14px]"
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={handleSend}
              returnKeyType="send"
              multiline
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={sending || !inputText.trim()}
              style={{
                backgroundColor: colors.pink[500],
                opacity: sending || !inputText.trim() ? 0.5 : 1,
              }}
              className="w-10 h-10 rounded-full items-center justify-center"
            >
              {sending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="send-outline" size={18} color="#fff" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default BookingChatScreen;
