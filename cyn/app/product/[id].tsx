import {
  Text,
  View,
  Image,
  Pressable,
  FlatList,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link, router, useLocalSearchParams } from "expo-router";
import React, { useState, useEffect, useRef } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { getProduct, getProducts } from "@/services/api/request";
import CarouselWithThumbnails, {
  formatNumberToThousands,
  RatingStars,
} from "@/components/reusables";
import { useDispatch } from "react-redux";
import { addToCart } from "@/components/store/slice/cartSlice";
import { ProductPropsType } from "@/types/type";
import { ProductRows } from "@/components/flatListItems/items";
import { useAppSelector } from "@/components/store/hooks";
import { RootState } from "@/components/store/store";
import { useNotification } from "@/components/NotificationContext";
import * as Haptics from "expo-haptics";
import { colors, radius, spacing } from "@/constants/theme";
import { Skeleton } from "@/components/ui/Skeleton";

function ProductDetailSkeleton() {
  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.surface.page }}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm, flexDirection: "row", justifyContent: "space-between" }}>
        <Skeleton width={40} height={40} radius={radius.full} />
        <Skeleton width={40} height={40} radius={radius.full} />
      </View>
      <View style={{ padding: spacing.md, gap: spacing.lg }}>
        <Skeleton height={280} radius={radius.lg} />
        <View style={{ gap: spacing.sm }}>
          <Skeleton width="70%" height={22} />
          <Skeleton width={100} height={16} />
          <Skeleton width={120} height={24} />
        </View>
        <View style={{ gap: spacing.xs }}>
          <Skeleton width="100%" height={14} />
          <Skeleton width="100%" height={14} />
          <Skeleton width="60%" height={14} />
        </View>
        <Skeleton height={52} radius={radius.md} />
      </View>
    </SafeAreaView>
  );
}

export default function Page() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  const [product, setProduct] = useState<any>();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [products, setProducts] = useState<any>();
  const [limit, setLimit] = useState(10);
  const [quantity, setQuantity] = useState(1);
  // Bumped by "Try again" to re-run the loading effect.
  const [reloadKey, setReloadKey] = useState(0);
  const { cart: cartItem } = useAppSelector((state: RootState) => state.cart);
  const { showNotification } = useNotification();

  const dispatch = useDispatch();
  const increaseQty = () => setQuantity((q) => q + 1);

  const decreaseQty = () => setQuantity((q) => (q > 1 ? q - 1 : 1));

  const onAddToCart = (product: ProductPropsType | null, quantity: number) => {
    if (!product) return;
    const existingItem = cartItem.find((i) => i.id === product.id);
    dispatch(addToCart({ ...product, quantity }));

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    showNotification({
      type: "success",
      title: existingItem ? "Quantity Updated" : "Added to Cart",
      message: `${product.title} x${quantity} added`,
      duration: 1500,
    });
  };

  const { id } = useLocalSearchParams();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [productRes, productsRes] = await Promise.all([
          getProduct(id as string),
          getProducts(limit),
        ]);

        setProduct(productRes.data);
        setProducts(productsRes);
      } catch (error: any) {
        setError(error?.message ?? "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchData();
    }
  }, [id, reloadKey]);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  // Failed to load: don't render an empty product that could be added to cart.
  if (!product) {
    return (
      <SafeAreaView className="flex-1 bg-[#FFF8FB]">
        <View className="px-4 pt-2">
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
            hitSlop={10}
            className="w-[40px] h-[40px] rounded-full bg-white items-center justify-center"
          >
            <Ionicons name="arrow-back" size={20} color="#101828" />
          </Pressable>
        </View>
        <View className="flex-1 items-center justify-center px-8 gap-[12px]">
          <Ionicons name="bag-handle-outline" size={40} color="#F6339A" />
          <Text style={{ fontFamily: "Manrope_700Bold", fontSize: 17, color: "#101828", textAlign: "center" }}>
            {error ? "We couldn't load this product" : "This product is no longer available"}
          </Text>
          {!!error && (
            <Pressable
              onPress={() => setReloadKey((k) => k + 1)}
              className="mt-[4px] h-[44px] px-[24px] rounded-[12px] bg-[#F6339A] items-center justify-center"
            >
              <Text style={{ fontFamily: "Manrope_600SemiBold", fontSize: 15, color: "#FFFFFF" }}>
                Try again
              </Text>
            </Pressable>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.surface.page }}>
      <View className="flex flex-row justify-between pt-2 items-center px-4">
        <Pressable
          onPress={() => {
            router.back();
          }}
        >
          <Ionicons name="chevron-back-outline" size={24} color={colors.text.primary} />
        </Pressable>

        <Pressable
          onPress={() => {
            router.push("/cart");
          }}
        >
          <Ionicons
            name="cart-outline"
            size={24}
            color={colors.text.primary}
          />
          <View
            style={{ backgroundColor: colors.pink[500] }}
            className="absolute -top-2 -right-2 w-5 h-5 rounded-full items-center justify-center"
          >
            <Text className="text-white text-[10px] font-bold">
              {cartItem.length}
            </Text>
          </View>
        </Pressable>
      </View>
      {/* Content */}
      <ScrollView className="flex-1">
        {/* Product Header */}
        <View className="pt-4 px-4">
          <CarouselWithThumbnails
            images={product?.images}
            height={213}
            borderRadius={radius.lg}
            thumbnailSize={86}
            thumbnailSpacing={8}
          />

          <View className="mt-4">
            <Text
              style={{ fontFamily: "Manrope_700Bold" }}
              className="text-[20px] mb-2"
            >
              {product?.title}
            </Text>

            <Text
              style={{ fontFamily: "Manrope_400Regular", color: colors.text.secondary }}
              className="text-[12px]"
            >
              {product?.category?.name}
            </Text>
          </View>

          <View className="flex-row items-center gap-4 mt-2">
            <RatingStars rating={product?.averageRating} />
          </View>

          <Text
            style={{ fontFamily: "Manrope_700Bold" }}
            className="text-[20px] mt-2"
          >
            ₦{formatNumberToThousands(product?.price)}
          </Text>

          {/* Details */}
          <View style={{ marginTop: spacing.lg }}>
            <Text style={{ fontFamily: "Manrope_600SemiBold" }} className="text-[14px]">
              Product Details
            </Text>
            <Text
              style={{ fontFamily: "Manrope_400Regular", color: colors.text.secondary }}
              className="text-[13px] mt-2"
            >
              {product?.description}
            </Text>
          </View>

          <View style={{ marginTop: spacing.lg }} className="flex flex-col">
            <Text style={{ fontFamily: "Manrope_600SemiBold" }} className="text-[14px]">
              Return Policy
            </Text>
            <Text
              style={{ fontFamily: "Manrope_400Regular", color: colors.text.secondary }}
              className="text-[13px] mt-2"
            >
              Free return within 7 days for all eligible items and full refund
            </Text>
          </View>
        </View>

        {/* Popular Products */}
        <View className="px-4 mt-8 pb-6">
          <Text
            style={{ fontFamily: "Manrope_600SemiBold" }}
            className="text-[16px] mb-4"
          >
            Most Popular Products
          </Text>

          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={products?.data?.slice(-4)}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <ProductRows
                id={item.id}
                title={item.title}
                image={item.coverImage}
                description={item.description}
                price={item.price}
                averageRating={item.averageRating}
              />
            )}
          />
        </View>
      </ScrollView>
      <View
        style={{ borderColor: colors.border.default }}
        className="bg-[#FFFFFF] py-[20px] px-[16px] border-t"
      >
        <View className="flex flex-row justify-between gap-[8px]">
          <View
            style={{ borderColor: colors.pink[500], borderRadius: radius.md }}
            className="flex-row items-center border px-3 py-2"
          >
            <Pressable onPress={decreaseQty} className="px-2">
              <Text style={{ color: colors.pink[500] }} className="text-lg">
                −
              </Text>
            </Pressable>

            <Text style={{ fontFamily: "Manrope_700Bold" }} className="mx-3 text-[16px]">
              {quantity}
            </Text>

            <Pressable onPress={increaseQty} className="px-2">
              <Text style={{ color: colors.pink[500] }} className="text-lg">
                +
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={{ borderColor: colors.pink[500], borderRadius: radius.md }}
            className="flex-1 py-3 border"
            onPress={() => onAddToCart(product, quantity)}
          >
            <Text
              style={{ color: colors.pink[500], fontFamily: "Manrope_500Medium" }}
              className="text-center"
            >
              Add to cart
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
