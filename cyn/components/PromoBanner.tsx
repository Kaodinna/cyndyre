import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { router, Href } from "expo-router";

type Slide = {
  title: string;
  subtitle: string;
  cta: string;
  href: Href;
  icon: keyof typeof Ionicons.glyphMap;
  colors: [string, string];
};

// Branded home banners (these replaced placeholder stock photos).
const SLIDES: Slide[] = [
  {
    title: "Book a stylist near you",
    subtitle: "Hair, nails, makeup and spa — at the studio or at home.",
    cta: "Find a stylist",
    href: "/(drawer)/(tabs)/services" as Href,
    icon: "cut-outline",
    colors: ["#F6339A", "#FF6EC7"],
  },
  {
    title: "Beauty essentials, delivered",
    subtitle: "Shop wigs, skincare and makeup from trusted vendors.",
    cta: "Shop now",
    href: "/(drawer)/(tabs)/category" as Href,
    icon: "bag-handle-outline",
    colors: ["#C6005C", "#F6339A"],
  },
  {
    title: "Track your cycle",
    subtitle: "Period and ovulation reminders, right in the app.",
    cta: "Open tracker",
    href: "/periodTrackerScreen" as Href,
    icon: "heart-outline",
    colors: ["#8B5CF6", "#EC4899"],
  },
];

export default function PromoBanner() {
  const width = Dimensions.get("window").width - 32;
  const height = 168;
  const [active, setActive] = useState(0);

  const onScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const slide = Math.round(
      nativeEvent.contentOffset.x / nativeEvent.layoutMeasurement.width,
    );
    if (slide !== active) setActive(slide);
  };

  return (
    <View style={{ gap: 10 }}>
      <ScrollView
        horizontal
        pagingEnabled
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        style={{ width, height, borderRadius: 20 }}
      >
        {SLIDES.map((slide) => (
          <LinearGradient
            key={slide.title}
            colors={slide.colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width, height, borderRadius: 20, padding: 20, overflow: "hidden" }}
          >
            <Ionicons
              name={slide.icon}
              size={120}
              color="rgba(255,255,255,0.16)"
              style={{ position: "absolute", right: -10, bottom: -18 }}
            />
            <View style={{ flex: 1, justifyContent: "space-between", maxWidth: "78%" }}>
              <View style={{ gap: 6 }}>
                <Text style={{ fontFamily: "Manrope_800ExtraBold", fontSize: 20, lineHeight: 26, color: "#FFFFFF" }}>
                  {slide.title}
                </Text>
                <Text style={{ fontFamily: "Manrope_500Medium", fontSize: 13, lineHeight: 18, color: "rgba(255,255,255,0.9)" }}>
                  {slide.subtitle}
                </Text>
              </View>
              <Pressable
                onPress={() => router.push(slide.href)}
                style={{
                  alignSelf: "flex-start",
                  backgroundColor: "#FFFFFF",
                  borderRadius: 999,
                  paddingHorizontal: 16,
                  height: 34,
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontFamily: "Manrope_700Bold", fontSize: 13, color: "#C6005C" }}>
                  {slide.cta}
                </Text>
              </Pressable>
            </View>
          </LinearGradient>
        ))}
      </ScrollView>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 6 }}>
        {SLIDES.map((s, i) => (
          <View
            key={s.title}
            style={{
              width: i === active ? 18 : 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: i === active ? "#F6339A" : "#FBCFE8",
            }}
          />
        ))}
      </View>
    </View>
  );
}
