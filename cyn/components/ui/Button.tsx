import React from "react";
import { ActivityIndicator, Pressable, PressableProps, ViewStyle, GestureResponderEvent } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Text } from "./Text";
import { colors, radius, spacing } from "@/constants/theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type ButtonVariant = "primary" | "secondary" | "outline" | "tertiary" | "destructive";
export type ButtonSize = "md" | "sm";

interface ButtonProps extends Omit<PressableProps, "children" | "style"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  style?: ViewStyle;
}

const HEIGHT: Record<ButtonSize, number> = { md: 48, sm: 40 };

function backgroundFor(variant: ButtonVariant, disabled: boolean): ViewStyle {
  switch (variant) {
    case "primary":
      return { backgroundColor: disabled ? colors.pink[200] : colors.pink[500] };
    case "secondary":
      return { backgroundColor: colors.pink[50] };
    case "outline":
      return {
        backgroundColor: "transparent",
        borderWidth: 1,
        borderColor: disabled ? colors.border.default : colors.text.primary,
      };
    case "tertiary":
      return { backgroundColor: "transparent" };
    case "destructive":
      return { backgroundColor: disabled ? colors.status.errorBg : colors.status.error };
  }
}

function textColorFor(variant: ButtonVariant): string {
  switch (variant) {
    case "primary":
    case "destructive":
      return colors.white;
    case "secondary":
      return colors.pink[700];
    case "outline":
    case "tertiary":
      return colors.text.primary;
  }
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  children,
  style,
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePressIn = (e: GestureResponderEvent) => {
    scale.value = withSpring(0.96, { damping: 15, stiffness: 400 });
    onPressIn?.(e);
  };
  const handlePressOut = (e: GestureResponderEvent) => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
    onPressOut?.(e);
  };

  const container: ViewStyle = {
    height: HEIGHT[size],
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    paddingHorizontal: spacing.md,
    ...backgroundFor(variant, isDisabled),
  };

  return (
    <AnimatedPressable
      disabled={isDisabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[container, style, animatedStyle]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={textColorFor(variant)} />
      ) : typeof children === "string" ? (
        <Text variant="bodyMedium" color={textColorFor(variant)}>
          {children}
        </Text>
      ) : (
        children
      )}
    </AnimatedPressable>
  );
}
