import { useEffect, useRef } from "react";
import { View, Text, Pressable, StyleSheet, Animated, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/constants/theme";
import {
  useNotification,
  type AppNotification,
  type NotificationType,
} from "@/components/NotificationContext";

const TYPE_CONFIG: Record<
  NotificationType,
  { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  success: { icon: "checkmark-circle", color: colors.status.success, bg: colors.status.successBg },
  info: { icon: "information-circle", color: colors.status.info, bg: colors.status.infoBg },
  warning: { icon: "warning", color: colors.status.warning, bg: colors.status.warningBg },
  error: { icon: "close-circle", color: colors.status.error, bg: colors.status.errorBg },
};

function ToastItem({
  notification,
  onDismiss,
}: {
  notification: AppNotification;
  onDismiss: () => void;
}) {
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const cfg = TYPE_CONFIG[notification.type];

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 18,
        stiffness: 200,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.toast,
        {
          backgroundColor: cfg.bg,
          borderLeftColor: cfg.color,
          transform: [{ translateY }],
          opacity,
        },
      ]}
    >
      <Ionicons name={cfg.icon} size={22} color={cfg.color} />
      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: cfg.color }]} numberOfLines={1}>
          {notification.title}
        </Text>
        {notification.message ? (
          <Text style={styles.message} numberOfLines={2}>
            {notification.message}
          </Text>
        ) : null}
      </View>
      <Pressable onPress={onDismiss} hitSlop={10} style={styles.closeBtn}>
        <Ionicons name="close" size={16} color={colors.text.secondary} />
      </Pressable>
    </Animated.View>
  );
}

export function NotificationToast() {
  const { notifications, dismissNotification } = useNotification();
  const insets = useSafeAreaInsets();

  if (notifications.length === 0) return null;

  return (
    <View style={[styles.container, { top: insets.top + 8 }]} pointerEvents="box-none">
      {notifications.map((n) => (
        <ToastItem key={n.id} notification={n} onDismiss={() => dismissNotification(n.id)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 9999,
    gap: 8,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderLeftWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 12,
      },
      android: { elevation: 8 },
    }),
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
  message: {
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 17,
    fontFamily: "Manrope_400Regular",
  },
  closeBtn: {
    padding: 2,
  },
});
