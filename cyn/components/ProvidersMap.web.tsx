import React from "react";
import { View, Text } from "react-native";

// react-native-maps has no web implementation. Metro picks this file instead of
// ProvidersMap.tsx when bundling for web, so a web build (used for previews)
// works; the iOS and Android builds are unaffected.
export const isMapConfigured = false;

export function ProvidersMap({ providers }: { providers: unknown[] }) {
  return (
    <View
      style={{
        flex: 1,
        minHeight: 240,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        gap: 8,
      }}
    >
      <Text style={{ fontFamily: "Manrope_600SemiBold", fontSize: 15, color: "#101828" }}>
        Map available in the app
      </Text>
      <Text
        style={{
          fontFamily: "Manrope_400Regular",
          fontSize: 13,
          color: "#4A5565",
          textAlign: "center",
        }}
      >
        Switch to the list view to browse {providers.length} nearby service providers.
      </Text>
    </View>
  );
}
