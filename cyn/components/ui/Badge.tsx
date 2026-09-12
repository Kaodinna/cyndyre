import React from "react";
import { View, ViewStyle } from "react-native";
import { Text } from "./Text";
import { colors, radius, spacing } from "@/constants/theme";

export type BadgeStatus = "success" | "error" | "warning" | "info" | "neutral" | "brand";

interface BadgeProps {
  label: string;
  status?: BadgeStatus;
}

const STATUS_MAP: Record<BadgeStatus, { bg: string; fg: string }> = {
  success: { bg: colors.status.successBg, fg: colors.status.success },
  error: { bg: colors.status.errorBg, fg: colors.status.error },
  warning: { bg: colors.status.warningBg, fg: colors.status.warning },
  info: { bg: colors.status.infoBg, fg: colors.status.info },
  neutral: { bg: colors.surface.subtle, fg: colors.text.secondary },
  brand: { bg: colors.pink[100], fg: colors.pink[700] },
};

export function Badge({ label, status = "neutral" }: BadgeProps) {
  const { bg, fg } = STATUS_MAP[status];
  const style: ViewStyle = {
    backgroundColor: bg,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    alignSelf: "flex-start",
  };

  return (
    <View style={style}>
      <Text variant="label" color={fg}>
        {label}
      </Text>
    </View>
  );
}
