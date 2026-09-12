import React from "react";
import { View, ViewProps, ViewStyle } from "react-native";
import { colors, radius, shadow, spacing } from "@/constants/theme";

interface CardProps extends ViewProps {
  padded?: boolean;
  elevated?: boolean;
  children: React.ReactNode;
}

export function Card({ padded = true, elevated = true, style, children, ...rest }: CardProps) {
  const cardStyle: ViewStyle = {
    backgroundColor: colors.surface.card,
    borderRadius: radius.xl,
    padding: padded ? spacing.md : 0,
    ...(elevated ? shadow.sm : {}),
  };

  return (
    <View style={[cardStyle, style]} {...rest}>
      {children}
    </View>
  );
}
