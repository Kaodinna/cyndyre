import {
  Pressable,
  View,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Image,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { Text } from "@/components/ui/Text";
import { colors, spacing } from "@/constants/theme";

export default function onboardingTwoScreen() {
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.surface.page,
      paddingTop: Platform.OS === "android" ? 25 : 0,
    },
  });
  const fashionShop = require("../assets/images/Sales consulting-pana 1.png");
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View className="p-4 flex justify-between flex-col flex-1">
        <View className="flex justify-between flex-row items-center">
          <Link href={"/"} asChild>
            <Pressable>
              <Ionicons name="arrow-back-outline" size={24} color={colors.text.primary} />
            </Pressable>
          </Link>
          <Link asChild href={"/getStarted"}>
            <Pressable>
              <Text variant="subsection" color={colors.pink[500]}>
                Skip
              </Text>
            </Pressable>
          </Link>
        </View>
        <View style={{ gap: spacing.xl, alignItems: "center" }}>
          <Image
            source={fashionShop}
            className="min-w-[350px] min-h-[233.33px]"
          />
          <View style={{ gap: spacing.md, alignItems: "center" }}>
            <Text variant="pageTitleSm">Make Payment</Text>
            <Text variant="body" color={colors.text.secondary} style={{ textAlign: "center" }}>
              You can make payment for your order conveniently, secured and
              safe. Our payment process is swift and easy
            </Text>
          </View>
        </View>
        <View className="">
          <View className="flex flex-row justify-end">
            <View className="w-[45%]"></View>
            <View className="w-[55%] flex flex-row justify-between items-center">
              <View className="flex flex-row gap-[4px]">
                <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: colors.border.default }} />
                <View style={{ width: 24, height: 8, borderRadius: 4, backgroundColor: colors.pink[500] }} />
                <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: colors.border.default }} />
              </View>
              <Link href={"/onboardingThree"} asChild>
                <Pressable>
                  <Text variant="subsection">Next</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
