import { View, Text, SectionList, Platform, Pressable, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useIsProductVendor } from "@/hooks/useIsProductVendor";
import { SafeAreaView } from "react-native-safe-area-context";
import { Href } from "expo-router";
import { useAuth } from "@/components/AuthContext";
import { colors, radius, spacing, shadow } from "@/constants/theme";

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Profile: "person-outline",
  Availability: "calendar-outline",
  "Withdrawal Bank": "wallet-outline",
  "Shipping Address": "location-outline",
  "Payment Methods": "card-outline",
  "Period Tracker": "heart-outline",
  "My Deliveries": "bicycle-outline",
  "My Orders": "receipt-outline",
  "Help Center": "help-circle-outline",
  "Privacy Policy": "shield-checkmark-outline",
  "Delete Account": "trash-outline",
};

const WEBSITE = "https://adellastyle.com";
const SUPPORT_EMAIL = "info@adellastyle.com";

export default function Tab() {
  const { user } = useAuth();
  const isRider = user?.role === "rider";
  const isProvider = user?.role === "businessOwner";
  const isProductVendor = useIsProductVendor();

  type MenuItem = {
    id: string;
    title: string;
    link?: Href;
    onPress?: () => void;
  };

  const openHelp = () =>
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Adella%20app%20help`);
  const openPrivacy = () => WebBrowser.openBrowserAsync(`${WEBSITE}/privacy-policy`);
  const openDeleteAccount = () =>
    WebBrowser.openBrowserAsync(`${WEBSITE}/delete-account`);
  const help: MenuItem = { id: "help", title: "Help Center", onPress: openHelp };
  const privacy: MenuItem = { id: "privacy", title: "Privacy Policy", onPress: openPrivacy };
  const deleteAccount: MenuItem = {
    id: "delete",
    title: "Delete Account",
    onPress: openDeleteAccount,
  };

  type Section = {
    title: string;
    data: MenuItem[];
  };

  const personalItems: MenuItem[] = isProvider
    ? [
        // Product vendors have no provider profile; their shop lives on the web.
        ...(isProductVendor
          ? [{ id: "1", title: "Profile", link: "/profile" as Href }]
          : [
              { id: "1", title: "Profile", link: "/serviceProviderProfile" as Href },
              { id: "2", title: "Availability", link: "/availabilityScreen" as Href },
            ]),
        { id: "3", title: "Withdrawal Bank", link: "/banks" as Href },
      ]
    : [
        { id: "1", title: "Profile", link: "/profile" },
        ...(isRider
          ? []
          : [
              { id: "3", title: "Shipping Address", link: "/shippingAddress" as Href },
              { id: "5", title: "Period Tracker", link: "/periodTrackerScreen" as Href },
            ]),
      ];

  const activityItems: MenuItem[] = isRider
    ? [
        { id: "1", title: "My Deliveries", link: "/riderDeliveries" as Href },
        help,
        privacy,
      ]
    : isProvider
      ? [help, privacy]
      : [{ id: "1", title: "My Orders", link: "/myOrders" as Href }, help, privacy];

  // Signed-out visitors only get the public items; the sign-in card is above.
  const sections: Section[] = user
    ? [
        { title: "Personal", data: personalItems },
        {
          title: isRider ? "Deliveries" : isProvider ? "Business" : "Shop",
          data: activityItems,
        },
        { title: "Account", data: [deleteAccount] },
      ]
    : [{ title: "Support", data: [help, privacy] }];


  return (
    <SafeAreaView
      className="flex flex-1"
      style={{ backgroundColor: colors.surface.page, paddingTop: Platform.OS === "android" ? 10 : 0 }}
    >
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xs }}>
        <Text style={{ fontFamily: "Manrope_700Bold", fontSize: 28, color: colors.text.primary }}>
          Settings
        </Text>
        {!user && (
          <View
            style={{
              marginTop: spacing.md,
              backgroundColor: colors.surface.card,
              borderRadius: radius.lg,
              padding: spacing.md,
              gap: spacing.sm,
              ...shadow.sm,
            }}
          >
            <Text style={{ fontFamily: "Manrope_700Bold", fontSize: 17, color: colors.text.primary }}>
              Welcome to Adella
            </Text>
            <Text style={{ fontFamily: "Manrope_400Regular", fontSize: 14, lineHeight: 20, color: colors.text.secondary }}>
              Sign in to track orders, manage bookings and save your addresses.
            </Text>
            <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: 4 }}>
              <Pressable
                onPress={() => router.push("/login")}
                style={{ flex: 1, height: 44, borderRadius: radius.md, backgroundColor: colors.pink[600], alignItems: "center", justifyContent: "center" }}
              >
                <Text style={{ fontFamily: "Manrope_600SemiBold", fontSize: 15, color: colors.white }}>Log in</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push("/signup")}
                style={{ flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.pink[600], alignItems: "center", justifyContent: "center" }}
              >
                <Text style={{ fontFamily: "Manrope_600SemiBold", fontSize: 15, color: colors.pink[600] }}>Create account</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
      <SectionList
        showsVerticalScrollIndicator={false}
        sections={sections}
        contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: spacing.xl, gap: spacing.xs }}
        renderSectionHeader={({ section }) => (
          <Text
            style={{
              fontFamily: "Manrope_600SemiBold",
              fontSize: 13,
              color: colors.text.muted,
              backgroundColor: colors.surface.page,
              paddingTop: spacing.lg,
              paddingBottom: spacing.xs,
            }}
          >
            {section.title}
          </Text>
        )}
        renderItem={({ item, index, section }) => {
          const isFirst = index === 0;
          const isLast = index === section.data.length - 1;
          const row = (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
                paddingVertical: spacing.sm + 2,
                paddingHorizontal: spacing.md,
                backgroundColor: colors.surface.card,
                borderTopLeftRadius: isFirst ? radius.lg : 0,
                borderTopRightRadius: isFirst ? radius.lg : 0,
                borderBottomLeftRadius: isLast ? radius.lg : 0,
                borderBottomRightRadius: isLast ? radius.lg : 0,
                borderBottomWidth: isLast ? 0 : 1,
                borderBottomColor: colors.border.subtle,
                ...(isFirst ? shadow.sm : {}),
              }}
            >
              <Ionicons
                name={ICONS[item.title] ?? "ellipse-outline"}
                size={20}
                color={colors.text.secondary}
              />
              <Text
                style={{ fontFamily: "Manrope_500Medium", fontSize: 15, color: colors.text.primary, flex: 1 }}
              >
                {item.title}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
            </View>
          );

          return item.link ? (
            <Link href={item.link} asChild>
              <Pressable>{row}</Pressable>
            </Link>
          ) : (
            <Pressable onPress={item.onPress}>{row}</Pressable>
          );
        }}
        keyExtractor={(item) => item.id}
      />
    </SafeAreaView>
  );
}
