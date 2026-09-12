import { View, Pressable, ScrollView } from "react-native";
import { DrawerContentComponentProps } from "@react-navigation/drawer";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "./AuthContext";
import { Text } from "@/components/ui/Text";
import { colors, radius, spacing } from "@/constants/theme";

function DrawerItem({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
        height: 48,
      }}
    >
      {icon}
      <Text variant="body" color={colors.text.primary}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function CustomDrawer(props: DrawerContentComponentProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const iconColor = colors.text.secondary;

  return (
    <View {...props} className="flex-1" style={{ backgroundColor: colors.surface.card }}>
      <View style={{ flex: 1, paddingVertical: spacing.xl, gap: spacing.lg }}>
        {/* User Info */}
        <View
          style={{
            marginHorizontal: spacing.lg,
            marginTop: spacing.lg,
            padding: spacing.md,
            borderRadius: radius.lg,
            backgroundColor: colors.pink[50],
          }}
        >
          <View style={{ flexDirection: "row", gap: spacing.sm, alignItems: "center" }}>
            <Ionicons name="person-circle-outline" size={44} color={colors.pink[500]} />
            {isAuthenticated ? (
              <View style={{ gap: 4 }}>
                <Text variant="subsection">{user?.fullName}</Text>
                <Text variant="caption" color={colors.text.muted}>
                  {user?.email}
                </Text>
              </View>
            ) : (
              <Pressable onPress={() => router.push("/login")}>
                <Text variant="subsection" color={colors.pink[700]}>
                  Login
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={{ height: 1, backgroundColor: colors.border.default }} />

        {/* Menu */}
        <ScrollView style={{ marginHorizontal: spacing.lg }}>
          {(user?.role === "customer" || user?.role === "rider") && (
            <DrawerItem
              icon={<Ionicons name="person-outline" size={22} color={iconColor} />}
              label="Profile"
              onPress={() => {
                props.navigation.closeDrawer();
                router.push("/profile");
              }}
            />
          )}
          {user?.role === "businessOwner" && (
            <DrawerItem
              icon={<Ionicons name="person-outline" size={22} color={iconColor} />}
              label="Profile"
              onPress={() => {
                props.navigation.closeDrawer();
                router.push("/serviceProviderProfile");
              }}
            />
          )}
          {user?.role === "rider" && (
            <DrawerItem
              icon={<Ionicons name="bicycle-outline" size={22} color={iconColor} />}
              label="My Deliveries"
              onPress={() => {
                props.navigation.closeDrawer();
                router.push("/riderDeliveries");
              }}
            />
          )}
          {user?.role !== "businessOwner" && user?.role !== "rider" && (
            <DrawerItem
              icon={<Ionicons name="receipt-outline" size={22} color={iconColor} />}
              label="My Orders"
              onPress={() => {
                props.navigation.closeDrawer();
                router.push("/myOrders");
              }}
            />
          )}
          {user?.role !== "businessOwner" && user?.role !== "rider" && (
            <DrawerItem
              icon={<Ionicons name="cart-outline" size={22} color={iconColor} />}
              label="Cart"
              onPress={() => {
                props.navigation.closeDrawer();
                router.push("/cart");
              }}
            />
          )}
          {user?.role !== "businessOwner" && user?.role !== "rider" && (
            <DrawerItem
              icon={<Ionicons name="calendar-outline" size={22} color={iconColor} />}
              label="Period Tracker"
              onPress={() => {
                props.navigation.closeDrawer();
                router.push("/periodTrackerScreen");
              }}
            />
          )}
          {user?.role !== "businessOwner" && user?.role !== "rider" && (
            <DrawerItem
              icon={<Ionicons name="calendar-clear-outline" size={22} color={iconColor} />}
              label="My Bookings"
              onPress={() => {
                props.navigation.closeDrawer();
                router.push("/myBookings");
              }}
            />
          )}
          {user?.role !== "businessOwner" && user?.role !== "rider" && (
            <DrawerItem
              icon={<Ionicons name="grid-outline" size={22} color={iconColor} />}
              label="Category"
              onPress={() => {
                props.navigation.closeDrawer();
                router.push("/category");
              }}
            />
          )}
          {user?.role === "businessOwner" && (
            <DrawerItem
              icon={<Ionicons name="calendar-outline" size={22} color={iconColor} />}
              label="Availability"
              onPress={() => {
                props.navigation.closeDrawer();
                router.push("/availabilityScreen");
              }}
            />
          )}
          {user?.role === "businessOwner" && (
            <DrawerItem
              icon={<Ionicons name="business-outline" size={22} color={iconColor} />}
              label="Withdrawal Bank"
              onPress={() => {
                props.navigation.closeDrawer();
                router.push("/banks");
              }}
            />
          )}
        </ScrollView>

        {/* Footer */}
        <View
          style={{
            marginTop: "auto",
            borderTopWidth: 1,
            borderTopColor: colors.border.default,
            paddingTop: spacing.lg,
            marginHorizontal: spacing.lg,
          }}
        >
          {isAuthenticated && (
            <View style={{ gap: spacing.sm }}>
              <DrawerItem
                icon={<Ionicons name="settings-outline" size={22} color={iconColor} />}
                label="Settings"
                onPress={() => {
                  props.navigation.closeDrawer();
                  router.push("/settings");
                }}
              />
              <DrawerItem
                icon={<Ionicons name="help-circle-outline" size={22} color={iconColor} />}
                label="Help Center"
                onPress={() => {
                  props.navigation.closeDrawer();
                  router.push("/cart");
                }}
              />
              <Pressable
                onPress={logout}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.sm,
                  height: 48,
                  paddingHorizontal: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: colors.status.errorBg,
                  marginTop: spacing.xs,
                }}
              >
                <Ionicons name="log-out-outline" size={22} color={colors.status.error} />
                <Text variant="bodyMedium" color={colors.status.error}>
                  Sign Out
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
