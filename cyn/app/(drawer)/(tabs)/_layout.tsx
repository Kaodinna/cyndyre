import { Tabs } from "expo-router";
import { Platform, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/components/AuthContext";
import { colors, radius, shadow } from "@/constants/theme";

const EXTRA_BOTTOM_PADDING = Platform.OS === "ios" ? 0 : 4;
const IOS_INSET_TRIM = 16;

export default function TabLayout() {
  const { user } = useAuth();
  const isRider = user?.role === "rider";
  const isVendor = user?.role === "businessOwner";
  const rawInsets = useSafeAreaInsets();
  const insets = {
    ...rawInsets,
    bottom:
      Platform.OS === "ios"
        ? Math.max(rawInsets.bottom - IOS_INSET_TRIM, 0)
        : rawInsets.bottom,
  };

  const TabBarLabel = ({ focused, title }: any) => {
    if (!focused) return null;
    return (
      <Text
        style={{
          fontFamily: "Manrope_600SemiBold",
          fontSize: 12,
          lineHeight: 16,
          color: colors.pink[500],
        }}
      >
        {title}
      </Text>
    );
  };

  const hiddenTab = { tabBarButton: () => null, headerShown: false } as any;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.pink[500],
        tabBarInactiveTintColor: colors.text.muted,
        tabBarStyle: {
          borderTopRightRadius: radius.lg,
          borderTopLeftRadius: radius.lg,
          borderTopWidth: 0,
          height: 64 + insets.bottom + EXTRA_BOTTOM_PADDING,
          paddingTop: 8,
          paddingBottom: insets.bottom + EXTRA_BOTTOM_PADDING,
          backgroundColor: colors.surface.card,
          ...shadow.md,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          headerShown: false,
          tabBarIcon: ({ color }) =>
            isRider ? (
              <Ionicons name="bicycle-outline" size={24} color={color} />
            ) : isVendor ? (
              <Ionicons name="speedometer-outline" size={24} color={color} />
            ) : (
              <Ionicons name="home-outline" size={24} color={color} />
            ),
          tabBarLabel: ({ focused }) => (
            <TabBarLabel
              focused={focused}
              title={isRider ? "Deliveries" : isVendor ? "Dashboard" : "Home"}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="category"
        options={{
          headerShown: false,
          tabBarIcon: ({ color }) =>
            isRider ? (
              <Ionicons name="cube-outline" size={24} color={color} />
            ) : isVendor ? (
              <Ionicons name="calendar-outline" size={24} color={color} />
            ) : (
              <Ionicons name="grid-outline" size={24} color={color} />
            ),
          tabBarLabel: ({ focused }) => (
            <TabBarLabel
              focused={focused}
              title={isRider ? "Available" : isVendor ? "Listings" : "Category"}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="services"
        options={
          isRider
            ? hiddenTab
            : {
                headerShown: false,
                tabBarIcon: ({ color }) =>
                  isVendor ? (
                    <Ionicons name="card-outline" size={24} color={color} />
                  ) : (
                    <Ionicons name="cut-outline" size={24} color={color} />
                  ),
                tabBarLabel: ({ focused }) => (
                  <TabBarLabel
                    focused={focused}
                    title={isVendor ? "Payments" : "Services"}
                  />
                ),
              }
        }
      />
      <Tabs.Screen
        name="cart"
        options={
          isRider
            ? hiddenTab
            : {
                headerShown: false,
                tabBarIcon: ({ color }) =>
                  isVendor ? (
                    <Ionicons name="chatbubble-outline" size={24} color={color} />
                  ) : (
                    <Ionicons name="cart-outline" size={24} color={color} />
                  ),
                tabBarLabel: ({ focused }) => (
                  <TabBarLabel
                    focused={focused}
                    title={isVendor ? "Chat" : "Cart"}
                  />
                ),
              }
        }
      />
      <Tabs.Screen
        name="settings"
        options={{
          headerShown: false,
          tabBarIcon: ({ color }) => (
            <Ionicons size={24} name="settings-outline" color={color} />
          ),
          tabBarLabel: ({ focused }) => (
            <TabBarLabel focused={focused} title="Settings" />
          ),
        }}
      />
    </Tabs>
  );
}
