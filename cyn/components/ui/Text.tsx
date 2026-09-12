import React from "react";
import { Text as RNText, TextProps as RNTextProps, TextStyle } from "react-native";
import { colors, typography } from "@/constants/theme";

type Variant = keyof typeof typography;

interface TextProps extends RNTextProps {
  variant?: Variant;
  color?: string;
  children: React.ReactNode;
}

export function Text({ variant = "body", color, style, children, ...rest }: TextProps) {
  const textStyle: TextStyle = {
    ...typography[variant],
    color: color ?? colors.text.primary,
  };

  return (
    <RNText style={[textStyle, style]} {...rest}>
      {children}
    </RNText>
  );
}
