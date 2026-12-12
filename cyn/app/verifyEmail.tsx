import { View, Image, Pressable, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { colors, radius, spacing } from "@/constants/theme";

export default function VerifyEmailScreen() {
  const logo = require("../assets/images/adella-icon.png");
  return (
    <SafeAreaView className="flex-1" edges={["top"]} style={{ backgroundColor: colors.surface.page }}>
      <StatusBar style="dark" backgroundColor={colors.surface.page} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm }}>
          <Link href={"/"} asChild>
            <Pressable
              style={{
                width: 40,
                height: 40,
                borderRadius: radius.full,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.surface.card,
              }}
              hitSlop={12}
            >
              <Ionicons name="arrow-back-outline" size={22} color={colors.text.primary} />
            </Pressable>
          </Link>
          <View style={{ alignItems: "center", marginTop: spacing.sm }}>
            <Image source={logo} style={{ height: 40, resizeMode: "contain" }} />
          </View>
        </View>

        <ScrollView alwaysBounceVertical={false}>
          <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.xl }}>
            <View style={{ gap: spacing.xs }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: radius.full,
                  backgroundColor: colors.pink[50],
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: spacing.sm,
                }}
              >
                <Ionicons name="mail-outline" size={26} color={colors.pink[500]} />
              </View>
              <Text variant="pageTitleSm">Verify Email</Text>
              <Text variant="body" color={colors.text.secondary}>
                We have sent a verification email to
              </Text>
              <Text variant="bodyMedium">edwin***h@a*y.com</Text>
            </View>

            <Text variant="body" color={colors.text.secondary} style={{ marginTop: spacing.lg }}>
              Didn&apos;t receive the email? Check spam folder or enter email
              address again
            </Text>

            <View style={{ marginTop: spacing.xl, gap: spacing.lg }}>
              <View style={{ gap: spacing.xs }}>
                <Text variant="label" color={colors.text.secondary}>
                  Email Address
                </Text>
                <View
                  style={{
                    borderRadius: radius.md,
                    borderWidth: 1,
                    borderColor: colors.border.default,
                    paddingHorizontal: spacing.md,
                    paddingVertical: 13,
                  }}
                >
                  <Text variant="body">edwinamah@azy.com</Text>
                </View>
              </View>

              <Link href={"/login"} asChild>
                <Button>Resend Email</Button>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
