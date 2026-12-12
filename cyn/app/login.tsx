import {
  View,
  Image,
  Pressable,
  Platform,
  UIManager,
  Animated,
  LayoutAnimation,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { loginSchema } from "@/helpers/schema";
import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useAuth } from "@/components/AuthContext";
import { SERVER_URL } from "@/utils/axios/axios";
import { useGoogleAuth, isGoogleAuthConfigured } from "@/hooks/use-google-auth";
import { googleLogin } from "@/services/api/request";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { colors, radius, spacing } from "@/constants/theme";
import { useNotification } from "@/components/NotificationContext";

export default function LoginScreen() {
  const baseUrl = `${SERVER_URL}/api/v1`;
  const { showNotification } = useNotification();

  const [loading, setLoading] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [allFieldsFilled, setAllFieldsFilled] = useState(false);
  const { login } = useAuth();
  const [googleRequest, googleResponse, promptGoogleAuth] = useGoogleAuth();
  const {
    watch,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });
  const watchedValues = watch();

  useEffect(() => {
    const fieldsFilled = Object.values(watchedValues).every(
      (value) => value !== "",
    );
    setAllFieldsFilled(fieldsFilled);
  }, [watchedValues]);
  if (
    Platform.OS === "android" &&
    UIManager.setLayoutAnimationEnabledExperimental
  ) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fadeIn = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300, // Adjust the duration as needed
      useNativeDriver: true,
    }).start();
  };

  const fadeOut = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300, // Adjust the duration as needed
      useNativeDriver: true,
    }).start();
  };

  useEffect(() => {
    if (errors.email || errors.password) {
      fadeIn();
    } else {
      fadeOut();
    }
  }, [errors.email, errors.password]);

  const handleLogin = async (formData: any) => {
    try {
      setLoading(true);
      const response = await axios.post(
        `${baseUrl}/auth/login`,
        // "https://cynderallabackend-production-ab60.up.railway.app/api/v1/auth/login",
        formData,
      );

      if (response.status === 201) {
        await login({
          accessToken: response.data.data.accessToken,
          role: response.data.data.user.role,
          fullName: response.data.data.user.fullName,
          email: response.data.data.user.email,
          id: response.data.data.user.id,
        });
        router.push("/(drawer)/(tabs)");
      } else {
        showNotification({
          type: "error",
          title: "Error",
          message: "An unexpected error occurred. Please try again.",
        });
      }
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message ?? "Login failed. Please try again.";

      showNotification({
        type: "error",
        title: "Error",
        message: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleGoogleResponse = async () => {
      if (googleResponse?.type !== "success") {
        if (googleResponse?.type === "error") {
          showNotification({
            type: "error",
            title: "Error",
            message: "Google sign-in failed. Please try again.",
          });
        }
        return;
      }

      const idToken = googleResponse.authentication?.idToken;
      if (!idToken) {
        showNotification({
          type: "error",
          title: "Error",
          message: "Could not get Google credentials. Please try again.",
        });
        return;
      }

      try {
        setLoading(true);
        const response = await googleLogin(idToken);
        await login({
          accessToken: response.data.data.accessToken,
          role: (response.data.data.user as any).role,
          fullName: (response.data.data.user as any).fullName,
          email: (response.data.data.user as any).email,
          id: (response.data.data.user as any).id,
        });
        router.push("/(drawer)/(tabs)");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message ?? "Google sign-in failed. Please try again.";
        showNotification({
          type: "error",
          title: "Error",
          message: errorMessage,
        });
      } finally {
        setLoading(false);
      }
    };

    handleGoogleResponse();
  }, [googleResponse]);

  const google = require("../assets/images/Google - Original.jpg");
  const apple = require("../assets/images/Apple - Original-2.jpg");
  const logo = require("../assets/images/adella-icon-black.png");
  if (loading)
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.pink[500]} />
      </View>
    );
  return (
    <SafeAreaView className="flex-1" edges={["top"]} style={{ backgroundColor: colors.surface.page }}>
      <StatusBar style="dark" backgroundColor={colors.surface.page} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm }}>
          <Pressable onPress={() => router.push("/")} style={styles.backButton} hitSlop={12}>
            <Ionicons name="arrow-back-outline" size={22} color={colors.text.primary} />
          </Pressable>
          <View style={{ alignItems: "center", marginTop: 0 }}>
            <Image source={logo} style={{ width: 44, height: 40, resizeMode: "contain" }} />
          </View>
        </View>

        <ScrollView alwaysBounceVertical={false} contentContainerStyle={{ flexGrow: 1 }}>
          <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.xs }}>
            <View style={{ gap: spacing.xs }}>
              <Text variant="pageTitleSm">Log into your account</Text>

              <View className="flex flex-row items-center">
                <Text variant="body" color={colors.text.secondary}>
                  Don&apos;t have an account?
                </Text>

                <Pressable onPress={() => router.push("/signup")}>
                  <Text variant="bodyMedium" color={colors.pink[700]} style={{ marginLeft: 4 }}>
                    Create Account
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={{ marginTop: spacing.md, gap: spacing.lg }}>
              <View style={{ gap: spacing.md }}>
                <View style={{ gap: spacing.xs }}>
                  <Text variant="label" color={colors.text.secondary}>
                    Email Address
                  </Text>
                  <Controller
                    control={control}
                    rules={{
                      required: true,
                    }}
                    render={({ field: { onChange, value } }) => (
                      <TextInput
                        textContentType="username" // iOS
                        autoComplete="email" // Android/modern RN
                        importantForAutofill="yes" // Android
                        keyboardType="email-address"
                        onChangeText={onChange}
                        value={value}
                        placeholder="Input your email address"
                        placeholderTextColor={colors.text.muted}
                        style={[
                          styles.input,
                          { borderColor: value ? colors.text.primary : colors.border.default },
                        ]}
                      />
                    )}
                    name="email"
                  />
                  <Animated.View style={{ opacity: fadeAnim }}>
                    <Text variant="caption" color={colors.status.error}>
                      {errors.email ? errors.email.message : "   "}
                    </Text>
                  </Animated.View>
                </View>

                <View style={{ gap: spacing.xs }}>
                  <Text variant="label" color={colors.text.secondary}>
                    Password
                  </Text>
                  <Controller
                    control={control}
                    rules={{
                      required: true,
                    }}
                    render={({ field: { onChange, value } }) => (
                      <View
                        style={[
                          styles.input,
                          styles.inputRow,
                          { borderColor: value ? colors.text.primary : colors.border.default },
                        ]}
                      >
                        <TextInput
                          style={{ flex: 1 }}
                          onChangeText={onChange}
                          value={value}
                          secureTextEntry={!isPasswordVisible}
                          placeholder="Input your password"
                          placeholderTextColor={colors.text.muted}
                          textContentType="password" // iOS
                          autoComplete="password" // Android/modern RN
                          importantForAutofill="yes"
                        />
                        <Pressable
                          onPress={() => setIsPasswordVisible(!isPasswordVisible)}
                          hitSlop={8}
                        >
                          <Ionicons
                            name={isPasswordVisible ? "eye-outline" : "eye-off-outline"}
                            size={20}
                            color={colors.text.muted}
                          />
                        </Pressable>
                      </View>
                    )}
                    name="password"
                  />
                  <Animated.View style={{ opacity: fadeAnim }}>
                    <Text variant="caption" color={colors.status.error}>
                      {errors.password ? errors.password.message : "   "}
                    </Text>
                  </Animated.View>
                </View>

                <Link href={"/forgotPassword"} asChild>
                  <Pressable hitSlop={8} style={{ alignSelf: "flex-end" }}>
                    <Text variant="bodyMedium" color={colors.pink[700]}>
                      Forgot password?
                    </Text>
                  </Pressable>
                </Link>
              </View>

              <Button
                onPress={handleSubmit(handleLogin)}
                disabled={!allFieldsFilled}
              >
                Login
              </Button>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, marginVertical: spacing.xl }}>
              <View style={{ flex: 1, height: 1, backgroundColor: colors.border.default }} />
              <Text variant="body" color={colors.text.muted}>
                Or
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: colors.border.default }} />
            </View>

            <View style={{ gap: spacing.md, paddingBottom: spacing.xxl }}>
              <Button
                variant="outline"
                disabled={!googleRequest || !isGoogleAuthConfigured}
                onPress={() => promptGoogleAuth()}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                  <Image source={google} style={{ height: 19, width: 19 }} />
                  <Text variant="bodyMedium">Continue with Google</Text>
                </View>
              </Button>
              <Button variant="outline">
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                  <Image source={apple} style={{ height: 19, width: 19 }} />
                  <Text variant="bodyMedium">Continue with Apple</Text>
                </View>
              </Button>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.surface.page,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface.card,
  },
  input: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    fontFamily: "Manrope_400Regular",
    fontSize: 15,
    color: colors.text.primary,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
});
