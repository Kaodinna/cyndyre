import {
  View,
  Image,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { forgotPasswordSchema } from "@/helpers/schema";
import { forgotPassword } from "@/services/api/request";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { colors, radius, spacing } from "@/constants/theme";
import { useNotification } from "@/components/NotificationContext";

export default function ForgotPasswordScreen() {
  const logo = require("@/assets/images/adella-icon-black.png");
  const [loading, setLoading] = useState(false);
  const { showNotification } = useNotification();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const handleSend = async (formData: { email: string }) => {
    try {
      setLoading(true);
      const response = await forgotPassword(formData.email);
      showNotification({
        type: "success",
        title: "Email sent",
        message:
          response.data?.message ??
          "Check your inbox for instructions to reset your password.",
      });
      router.push("/login");
    } catch (error: any) {
      showNotification({
        type: "error",
        title: "Error",
        message:
          error.response?.data?.message ?? "Could not send reset email. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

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
            <Image source={logo} style={{ width: 44, height: 40, resizeMode: "contain" }} />
          </View>
        </View>

        <ScrollView alwaysBounceVertical={false}>
          <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.xl }}>
            <View style={{ gap: spacing.xs }}>
              <Text variant="pageTitleSm">Forgot Password</Text>
              <Text variant="body" color={colors.text.secondary}>
                Enter the email you used to create your account so we can
                send you instructions on how to reset your password.
              </Text>
            </View>

            <View style={{ marginTop: spacing.xl, gap: spacing.lg }}>
              <View style={{ gap: spacing.xs }}>
                <Text variant="label" color={colors.text.secondary}>
                  Email Address
                </Text>
                <Controller
                  control={control}
                  name="email"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      placeholder="Input your email address"
                      placeholderTextColor={colors.text.muted}
                      style={{
                        borderRadius: radius.md,
                        borderWidth: 1,
                        borderColor: value ? colors.text.primary : colors.border.default,
                        paddingHorizontal: spacing.md,
                        paddingVertical: 13,
                        fontFamily: "Manrope_400Regular",
                        fontSize: 15,
                        color: colors.text.primary,
                      }}
                    />
                  )}
                />
                {errors.email && (
                  <Text variant="caption" color={colors.status.error}>
                    {errors.email.message}
                  </Text>
                )}
              </View>

              <Button onPress={handleSubmit(handleSend)} loading={loading}>
                Send Email
              </Button>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
