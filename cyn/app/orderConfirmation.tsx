import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  Image,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppDispatch, useAppSelector } from "@/components/store/hooks";
import {
  decreaseQuantity,
  increaseQuantity,
  removeMultipleItems,
} from "@/components/store/slice/cartSlice";
import * as WebBrowser from "expo-web-browser";
import { RootState } from "@/components/store/store";
import { formatNumberToThousands } from "@/components/reusables";
import {
  addProductOrder,
  DEFAULT_DELIVERY_FEE,
  getDeliveryFee,
  getShippingAddress,
} from "@/services/api/request";
import { router, useFocusEffect } from "expo-router";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/ui/Button";
import { colors } from "@/constants/theme";

type CartItemProps = {
  id?: string;
  title: string;
  description: string;
  price: number;
  qty: number;
  image: any;
  onIncrease: () => void;
  onDecrease: () => void;
};

function CartItemRow({ id, title, image, description, price, qty, onIncrease, onDecrease }: CartItemProps) {
  return (
    <View className="flex flex-row mt-3 bg-white rounded-[12px] p-[10px] gap-[12px]">
      <Image
        source={typeof image === "string" ? { uri: image } : image}
        className="w-[88px] h-[96px] rounded-[8px] bg-[#F5F5F5]"
      />
      <View className="flex-1 justify-between">
        <View className="gap-[4px]">
          <Text
            className="text-[15px] text-[#101828]"
            style={{ fontFamily: "Manrope_600SemiBold" }}
            numberOfLines={2}
          >
            {title}
          </Text>
          <Text
            className="text-[12px] text-[#667085]"
            style={{ fontFamily: "Manrope_400Regular", lineHeight: 17 }}
            numberOfLines={2}
          >
            {description}
          </Text>
        </View>
        <View className="flex flex-row items-center justify-between mt-[8px]">
          <Text className="text-[#050404] text-[16px]" style={{ fontFamily: "Manrope_700Bold" }}>
            ₦{formatNumberToThousands(price)}
          </Text>
          <View className="flex-row items-center gap-[8px]">
            <Pressable
              onPress={onDecrease}
              hitSlop={6}
              className="w-[28px] h-[28px] border-[#FF9ED9] border-[1px] rounded-full justify-center items-center"
            >
              <Ionicons name="remove" size={16} color="#F6339A" />
            </Pressable>
            <Text
              className="text-[14px] text-[#050404] min-w-[18px] text-center"
              style={{ fontFamily: "Manrope_600SemiBold" }}
            >
              {qty}
            </Text>
            <Pressable
              onPress={onIncrease}
              hitSlop={6}
              className="w-[28px] h-[28px] bg-[#FF6EC7] rounded-full justify-center items-center"
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function OrderConfirmation() {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [addressLoading, setAddressLoading] = useState(true);
  const [checkout, setCheckout] = useState<string>("");
  const [orderedItemIds, setOrderedItemIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const dispatch = useAppDispatch();
  const selectedItems = useAppSelector((state) => state.cart.selectedItems ?? []);
  const { cart: cartItem } = useAppSelector((state: RootState) => state.cart ?? []);

  const itemsToOrder = useMemo(
    () => cartItem.filter((item) => selectedItems.includes(item.id)),
    [cartItem, selectedItems],
  );

  const totalSelectedCost = useMemo(
    () => itemsToOrder.reduce((total, item) => total + (item.quantity ?? 1) * item.price, 0),
    [itemsToOrder],
  );

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId),
    [addresses, selectedAddressId],
  );

  const [deliveryFee, setDeliveryFee] = useState(DEFAULT_DELIVERY_FEE);
  useEffect(() => {
    getDeliveryFee().then(setDeliveryFee);
  }, []);

  const fetchAddresses = useCallback(async () => {
    if (!user?.id) return;
    try {
      setAddressLoading(true);
      const res = await getShippingAddress(user.id);
      const list: any[] = (res as any).data ?? [];
      setAddresses(list);
      // auto-select default or first
      const def = list.find((a: any) => a.isDefault) ?? list[0];
      if (def) setSelectedAddressId(def.id);
    } catch {
      setAddresses([]);
    } finally {
      setAddressLoading(false);
    }
  }, [user?.id]);

  // Refetch whenever the screen regains focus, so an address added on the
  // shipping-address screen shows up on return.
  useFocusEffect(
    useCallback(() => {
      fetchAddresses();
    }, [fetchAddresses]),
  );

  const handlePayNow = async () => {
    if (!checkout) return;
    await WebBrowser.openBrowserAsync(checkout);
    dispatch(removeMultipleItems({ ids: orderedItemIds }));
    router.replace("/(drawer)/(tabs)/cart");
  };

  const handleProceed = async () => {
    if (!selectedAddress) {
      Alert.alert("No address", "Please select or add a delivery address before proceeding.");
      return;
    }
    if (itemsToOrder.length === 0) {
      Alert.alert("Empty cart", "Select at least one item to order.");
      return;
    }

    const deliveryAddressStr = [
      selectedAddress.address,
      selectedAddress.townOrCity,
      selectedAddress.state,
      selectedAddress.country,
      selectedAddress.postalCode,
    ]
      .filter(Boolean)
      .join(", ");

    const cart = itemsToOrder.map((item) => ({ product: item.id, count: item.quantity }));
    // The server adds the delivery fee itself.
    const payload = { cart, deliveryAddress: deliveryAddressStr };

    try {
      setLoading(true);
      const response = await addProductOrder(payload);
      const checkoutLink = response.data?.data?.checkoutLink;
      if (response.status === 201 && checkoutLink) {
        setCheckout(checkoutLink);
        setOrderedItemIds(itemsToOrder.map((i) => i.id));
      } else {
        Alert.alert("Error", response.data?.message ?? "Payment could not be initialised. Please try again.");
      }
    } catch (error: any) {
      Alert.alert("Error", error?.response?.data?.message ?? "Failed to create order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#FF6EC7" />
      </View>
    );
  }

  return (
    <SafeAreaView
      edges={["bottom"]}
      className="flex-1 flex bg-[#FFF8FB]"
      style={{ paddingTop: Platform.OS === "android" ? 10 : 0 }}
    >
      <ScrollView className="mx-4" showsVerticalScrollIndicator={false}>
        <View className="flex flex-col gap-[40px] mt-4">
          <View className="flex flex-col gap-[24px]">

            {/* Delivery address section */}
            <View className="flex flex-col gap-[10px]">
              <View className="flex flex-row items-center justify-between mb-1">
                <Text className="text-[16px] text-[#050404]" style={{ fontFamily: "Manrope_700Bold" }}>
                  Delivery Address
                </Text>
                <Pressable onPress={() => router.push("/shippingAddress")}>
                  <Text className="text-[13px] text-[#FF6EC7]" style={{ fontFamily: "Manrope_600SemiBold" }}>
                    + Add / Manage
                  </Text>
                </Pressable>
              </View>

              {addressLoading ? (
                <ActivityIndicator color="#FF6EC7" />
              ) : addresses.length === 0 ? (
                <Pressable
                  onPress={() => router.push("/shippingAddress")}
                  style={styles.card}
                  className="flex flex-row items-center gap-3 px-[22px] py-[16px] bg-white rounded-[12px]"
                >
                  <Ionicons name="location-outline" size={20} color="#FF6EC7" />
                  <Text className="text-[13px] text-[#585757]" style={{ fontFamily: "Manrope_400Regular" }}>
                    No saved addresses. Tap to add one.
                  </Text>
                </Pressable>
              ) : (
                addresses.map((addr) => (
                  <Pressable
                    key={addr.id}
                    onPress={() => setSelectedAddressId(addr.id)}
                    style={styles.card}
                    className={`flex flex-row items-start gap-3 px-[16px] py-[14px] rounded-[12px] ${
                      selectedAddressId === addr.id ? "bg-[#FFF1F9] border-[1.5px] border-[#FF6EC7]" : "bg-white"
                    }`}
                  >
                    <View className="mt-[2px]">
                      <Ionicons
                        name={selectedAddressId === addr.id ? "radio-button-on" : "radio-button-off"}
                        size={18}
                        color={selectedAddressId === addr.id ? "#FF6EC7" : "#B2B1B1"}
                      />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[13px] text-[#050404]" style={{ fontFamily: "Manrope_600SemiBold" }}>
                        {[addr.address, addr.townOrCity, addr.state].filter(Boolean).join(", ")}
                      </Text>
                      <Text className="text-[11px] text-[#585757] mt-1" style={{ fontFamily: "Manrope_400Regular" }}>
                        {[addr.country, addr.postalCode].filter(Boolean).join(" · ")}
                      </Text>
                      {addr.isDefault && (
                        <View className="mt-1 self-start bg-[#FFD2EE] px-2 py-[2px] rounded-full">
                          <Text className="text-[10px] text-[#C6005C]" style={{ fontFamily: "Manrope_600SemiBold" }}>Default</Text>
                        </View>
                      )}
                    </View>
                  </Pressable>
                ))
              )}
            </View>

            {/* Items */}
            <View>
              <View className="flex flex-row justify-between pt-2 items-center">
                <View className="flex flex-row items-center">
                  <Text className="text-[18px] mr-[4px]" style={{ fontFamily: "Manrope_700Bold" }}>Items</Text>
                  <View className="py-[2px] px-[4px] bg-[#FFD2EE] rounded-[24px] w-[24px] h-[24px] justify-center items-center">
                    <Text className="font-[500] text-[14px]" style={{ fontFamily: "Manrope_500Medium" }}>
                      {itemsToOrder.length}
                    </Text>
                  </View>
                </View>
              </View>

              <FlatList
                data={itemsToOrder}
                renderItem={({ item }) => (
                  <CartItemRow
                    id={item.id}
                    title={item.title}
                    description={item.description}
                    price={item.price}
                    qty={item.quantity}
                    image={item.coverImage}
                    onIncrease={() => dispatch(increaseQuantity({ id: item.id }))}
                    onDecrease={() => dispatch(decreaseQuantity({ id: item.id }))}
                  />
                )}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
              />
            </View>

            {/* Delivery */}
            <View className="flex flex-row items-center justify-between">
              <Text className="text-[15px] text-[#585757]" style={{ fontFamily: "Manrope_500Medium" }}>Delivery</Text>
              <Text className="text-[15px] text-[#585757]" style={{ fontFamily: "Manrope_500Medium" }}>
                ₦ {formatNumberToThousands(deliveryFee)}
              </Text>
            </View>

            {/* Total */}
            <View className="flex flex-row items-center justify-between">
              <Text className="text-[18px] text-[#050404] text-center" style={{ fontFamily: "Manrope_800ExtraBold" }}>Total</Text>
              <Text className="text-[18px] text-[#050404] text-center" style={{ fontFamily: "Manrope_700Bold" }}>
                ₦ {formatNumberToThousands(totalSelectedCost + deliveryFee)}
              </Text>
            </View>
          </View>

          {!checkout ? (
            <Button onPress={handleProceed}>Proceed</Button>
          ) : (
            <Button onPress={handlePayNow}>Pay Now</Button>
          )}

          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 12, marginBottom: 32 }}
          >
            <Ionicons name="lock-closed-outline" size={13} color={colors.text.muted} />
            <Text
              style={{ fontFamily: "Manrope_400Regular", fontSize: 12, color: colors.text.muted }}
            >
              Secure checkout · Your payment details are protected
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowColor: "#585757",
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  loaderContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
});
