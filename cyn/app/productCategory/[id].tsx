import {
  View,
  Text,
  StyleSheet,
  Image,
  TextInput,
  FlatList,
  ScrollView,
  Pressable,
  Platform,
  Button,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link, router, useLocalSearchParams } from "expo-router";
import ImageSlider from "@/components/imaageSlider";
import { useCallback, useEffect, useState } from "react";
import { getCategories, getProducts } from "@/services/api/request";
import { EmptyList, filterItemsWithNullParent } from "@/components/reusables";
import { Category } from "@/types/type";
import { Item, Product, Listing } from "@/components/flatListItems/items";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/constants/theme";
import { Skeleton } from "@/components/ui/Skeleton";

function ProductGridSkeleton() {
  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.surface.page, paddingTop: Platform.OS === "android" ? 10 : 0 }}
    >
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm, flexDirection: "row", justifyContent: "space-between" }}>
        <Skeleton width={40} height={40} />
        <Skeleton width={40} height={40} radius={radius.full} />
      </View>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.md, gap: spacing.md }}>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Skeleton height={48} radius={radius.md} style={{ flex: 1 }} />
          <Skeleton width={48} height={48} radius={radius.full} />
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginTop: spacing.sm }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} width="47%" height={200} radius={radius.lg} />
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function Tab() {
  const profilepix = require("@/assets/images/profilePhoto.jpg");

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [products, setProducts] = useState<any>();
  const [limit, setLimit] = useState(10);
  const { id } = useLocalSearchParams();

  const renderHeader = () => (
    <View className="pt-2 px-4">
      <View className=" flex flex-row gap-2 justify-between pr-4 mb-4">
        <View
          className="flex flex-row h-[48px] items-center justify-between bg-white py-[13px] px-[16px] w-[80%]"
          style={[styles.card, { borderRadius: radius.md }]}
        >
          <Ionicons name="search-outline" size={20} color={colors.text.muted} />
          <TextInput
            placeholder={`Search`}
            placeholderTextColor={colors.text.muted}
            className="flex-1 mx-[8px]"
            style={{ fontFamily: "Manrope_400Regular", fontSize: 15 }}
          />
          <Ionicons
            name="briefcase-outline"
            size={20}
            color={colors.text.muted}
          />
        </View>

        <View className="w-[20%] flex items-end">
          <Link href={"/notification"}>
            <View
              className="w-[48px] h-[48px] bg-white rounded-full flex justify-center items-center"
              style={styles.card}
            >
              <Ionicons name="notifications-outline" size={22} color={colors.text.primary} />
            </View>
          </Link>
        </View>
      </View>
    </View>
  );

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const response = await getProducts(limit, id as string);
      setProducts(response);
    } catch (err: any) {
      setError(err?.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [limit, id]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const logo = require("../../assets/images/adella-icon-black.png");
  if (loading) {
    return <ProductGridSkeleton />;
  }

  // This is the category's "View All" page, so show every product.
  const data = products?.data ?? [];
  const categoryName: string = data[0]?.category?.name ?? "";

  return (
    <SafeAreaView
      className="flex-1"
      style={{
        backgroundColor: colors.surface.page,
        paddingTop: Platform.OS === "android" ? 10 : 0,
      }}
    >
      <View className="flex flex-row items-center py-[8px] px-4 gap-[12px]">
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          hitSlop={10}
          className="w-[40px] h-[40px] rounded-full bg-white items-center justify-center"
        >
          <Ionicons name="arrow-back" size={20} color="#101828" />
        </Pressable>
        <Text
          style={{ fontFamily: "Manrope_700Bold" }}
          className="text-[18px] text-[#050404] flex-1"
          numberOfLines={1}
        >
          {categoryName || "Products"}
        </Text>
        <Image source={logo} style={{ width: 28, height: 28 }} />
      </View>

      <FlatList
        ListHeaderComponent={renderHeader}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
        columnWrapperStyle={{ justifyContent: "space-between" }}
        numColumns={2}
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Product
            id={item.id}
            title={item.title}
            image={item.coverImage}
            description={item.description}
            price={item.price}
            averageRating={item.averageRating}
          />
        )}
        ListEmptyComponent={
          <EmptyList message="You have no products in this category" />
        }
        refreshing={loading}
        onRefresh={() => fetchProducts()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    shadowColor: "black",
    shadowOffset: {
      width: 0,
      height: 0.5,
    },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 14,
  },
});
