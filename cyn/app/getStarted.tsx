import {
  View,
  StatusBar,
  StyleSheet,
  ImageBackground,
} from "react-native";
import { Link } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { colors, spacing } from "@/constants/theme";

export default function GetStarted() {
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      flexDirection: "column",
    },
    text: {
      fontSize: 25,
      fontWeight: "500",
    },
    image: {
      flex: 1,
      resizeMode: "cover",
      justifyContent: "center",
    },
    backgroundGradient: {
      flex: 1,
    },
  });
  const fashionShop = require("../assets/images/unsplash_fouVDmGXoPI.png");
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ImageBackground style={styles.image} source={fashionShop}>
        <LinearGradient
          colors={["rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0.63)"]}
          style={styles.backgroundGradient}
        >
          <View className="flex flex-col">
            <View className="h-[60%]"></View>
            <View style={{ height: "40%", paddingHorizontal: spacing.md }}>
              <View style={{ gap: spacing.lg }}>
                <Text variant="pageTitleSm" color={colors.white} style={{ textAlign: "center" }}>
                  You want Authentic, here you go!
                </Text>
                <Text variant="body" color={colors.white} style={{ textAlign: "center" }}>
                  Find it here, buy it now!
                </Text>
                <Link href={"/(drawer)/(tabs)"} asChild>
                  <Button>Get Started</Button>
                </Link>
              </View>
            </View>
          </View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}
