import React from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";

// Shown when a screen's data failed to load (usually a weak connection), so
// people get a way to retry instead of an unexplained empty screen.
export function LoadErrorBanner({
  message = "We couldn't load this. Check your connection and try again.",
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <View
      style={{
        marginHorizontal: 16,
        marginVertical: 8,
        padding: 12,
        borderRadius: 12,
        backgroundColor: "#FEF3F2",
        borderWidth: 1,
        borderColor: "#FECDCA",
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
      }}
    >
      <Ionicons name="cloud-offline-outline" size={20} color="#D92D20" />
      <Text
        style={{ flex: 1, fontFamily: "Manrope_500Medium", fontSize: 13, lineHeight: 18, color: "#912018" }}
      >
        {message}
      </Text>
      <Pressable
        onPress={onRetry}
        hitSlop={8}
        style={{ paddingHorizontal: 12, height: 32, borderRadius: 8, backgroundColor: "#D92D20", justifyContent: "center" }}
      >
        <Text style={{ fontFamily: "Manrope_600SemiBold", fontSize: 13, color: "#FFFFFF" }}>
          Try again
        </Text>
      </Pressable>
    </View>
  );
}
