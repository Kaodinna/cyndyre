import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  Image,
  FlatList,
  Pressable,
  Platform,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  Alert,
  Share,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createBooking,
  getBookingsForCustomer,
  getProducts,
  getProviderAvailableDates,
  getProviderAvailableTimes,
  getServiceProviderById,
  getServicesByServiceProviderId,
  servicePayment,
} from "@/services/api/request";
import {
  CalendarPicker,
  EmptyList,
  formatNumberToThousands,
  getPercentage,
  InfoCard,
  InfoRowText,
  PaymentOptionCard,
  ServiceOptionCard,
  StatusModal,
  summarizeBusinessHours,
  TabButtons,
  TimeSlotGrid,
} from "@/components/reusables";
import { ProductPropsType } from "@/types/type";
import {
  SelectedService,
  ServiceDetails,
} from "@/components/flatListItems/items";
import { router, useLocalSearchParams } from "expo-router";
import BottomSheet from "@/components/bottomSheet";
import { useAuth } from "@/components/AuthContext";
import * as WebBrowser from "expo-web-browser";
import { colors, radius, spacing } from "@/constants/theme";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { apiErrorMessage } from "@/helpers/apiError";
import { LoadErrorBanner } from "@/components/ui/LoadErrorBanner";

function ServiceProviderSkeleton() {
  return (
    <View className="flex-1 bg-[#ffffff]">
      <Skeleton height={220} radius={0} />
      <View style={{ padding: spacing.md, gap: spacing.lg }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Skeleton width="60%" height={22} />
          <Skeleton width={60} height={22} radius={radius.full} />
        </View>
        <Skeleton width={140} height={14} />
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} width={90} height={90} radius={radius.lg} />
          ))}
        </View>
        <View style={{ gap: spacing.xs }}>
          <Skeleton width="100%" height={14} />
          <Skeleton width="100%" height={14} />
          <Skeleton width="50%" height={14} />
        </View>
        <Skeleton height={52} radius={radius.md} />
      </View>
    </View>
  );
}

function to12h(time24: string): string {
  const [h, m] = time24.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

interface ServiceItem {
  serviceId: string;
}

interface AppointmentFormData {
  providerId: string;
  services: ServiceItem[];
  appointmentDate: string;
  appointmentTime: string;
  serviceLocation: string;

  paymentOption: string;
  isHomeService: boolean;
}

// Whether the provider's business hours say they're open right now; null when
// they haven't set hours (then no badge is shown rather than a guess).
const DAY_KEYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
function isOpenNow(businessHours: any): boolean | null {
  if (!businessHours) return null;
  const now = new Date();
  const today = businessHours[DAY_KEYS[now.getDay()]];
  if (!today) return null;
  if (!today.isOpen || !today.open || !today.close) return false;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const toMin = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + (m || 0);
  };
  return minutes >= toMin(today.open) && minutes < toMin(today.close);
}

export default function Tab() {
  const [selected, setSelected] = useState<"walkin" | "home" | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<
    "upfront" | "deferred" | null
  >(null);
  const [date, setDate] = useState<string | null>(null);
  const { user, isAuthenticated, logout } = useAuth();

  const [error, setError] = useState<string | null>(null);
  // Bumped by "Try again" to re-run the loading effect.
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const [listings, setListings] = useState<any[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [state, setState] = useState(1);
  const [apiError, setApiError] = useState<string | null>(null);

  const [isSheetVisible, setSheetVisible] = useState(false);
  const [serviceProvider, setServiceProvider] = useState<any>();
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [products, setProducts] = useState<ProductPropsType[]>();
  const [limit, setLimit] = useState(10);
  const [openChatLoading, setOpenChatLoading] = useState(false);
  const [availableDates, setAvailableDates] = useState<{ date: string; isAvailable: boolean }[]>([]);
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const [datesLoading, setDatesLoading] = useState(false);
  const [timesLoading, setTimesLoading] = useState(false);

  const { id } = useLocalSearchParams();

  const tabs = useMemo(
    () =>
      products && products.length > 0
        ? ["About", "Reviews", "Services", "Products"]
        : ["About", "Reviews", "Services"],
    [products],
  );
  const [activeTab, setActiveTab] = useState(0);
  const [formData, setFormData] = useState<AppointmentFormData>({
    providerId: id as string,
    services: [
      {
        serviceId: "",
      },
    ],
    appointmentDate: "",
    appointmentTime: "",
    serviceLocation: "",

    paymentOption: "",
    isHomeService: true,
  });

  useEffect(() => {
    let mounted = true;

    const loadCustomerData = async () => {
      try {
        setPageLoading(true);

        const [serviceProviderRes, listingRes] = await Promise.all([
          getServiceProviderById(id as string),
          getServicesByServiceProviderId(id as string),
        ]);

        if (!mounted) return;
        setServiceProvider(serviceProviderRes.data);
        setListings(listingRes.data);
      } catch (err: any) {
        setError(err?.message);
      } finally {
        mounted && setPageLoading(false);
      }
    };

    loadCustomerData();
    return () => {
      mounted = false;
    };
  }, [id, reloadKey]);

  useEffect(() => {
    const vendorUserId = serviceProvider?.user?.id ?? serviceProvider?.user;
    if (!vendorUserId) return;
    let mounted = true;

    const fetchProducts = async () => {
      try {
        setProductsLoading(true);
        const response = await getProducts(limit, undefined, undefined, vendorUserId);
        mounted && setProducts(response.data);
      } catch (err: any) {
        setError(err?.message);
      } finally {
        mounted && setProductsLoading(false);
      }
    };

    fetchProducts();
    return () => {
      mounted = false;
    };
  }, [limit, serviceProvider?.user]);

  // Load available dates for next 60 days when step 2 is reached
  useEffect(() => {
    if (state !== 2 || !id) return;
    const loadDates = async () => {
      try {
        setDatesLoading(true);
        const today = new Date();
        const end = new Date();
        end.setDate(today.getDate() + 60);
        const startStr = today.toISOString().split("T")[0];
        const endStr = end.toISOString().split("T")[0];
        const result = await getProviderAvailableDates(id as string, startStr, endStr);
        setAvailableDates(result.map((d) => ({ date: d.date, isAvailable: d.isAvailable })));
      } catch {
        setAvailableDates([]);
      } finally {
        setDatesLoading(false);
      }
    };
    loadDates();
  }, [state, id]);

  // Load available times when a date is selected
  useEffect(() => {
    if (!date || !id) return;
    const loadTimes = async () => {
      try {
        setTimesLoading(true);
        setSelectedTime(null);
        const result = await getProviderAvailableTimes(id as string, date);
        setAvailableTimes(result.availableTimes ?? []);
      } catch {
        setAvailableTimes([]);
      } finally {
        setTimesLoading(false);
      }
    };
    loadTimes();
  }, [date, id]);

  const handleSubmit = async () => {
    setLoading(true);

    try {
      // 3️⃣ Call your API
      const payload = {
        ...formData,
        appointmentDate: date,
        appointmentTime: selectedTime,
        serviceLocation: selected,
        paymentOption: selectedPayment,
      };
      // console.log("payload3444", payload);

      const response = await createBooking(payload);

      if (response) {
        if (selectedPayment === "deferred") {
          router.push("/(drawer)/(tabs)/services");
          setSheetVisible(false);
          setShowSuccess(true);
        }
        if (selectedPayment === "upfront") {
          const servicePayload = {
            paymentProcessor: "paystack",
            amount: totalCost,
            bookingId: response.data._id,
          };

          const checkOutLink = await servicePayment(servicePayload);

          await WebBrowser.openBrowserAsync(checkOutLink.data.checkoutLink);
          router.push("/(drawer)/(tabs)/services");
          setSheetVisible(false);
          setShowSuccess(true);
        }
      } else {
        setApiError(
          response.message || "Failed to add service. Please try again.",
        );
      }
    } catch (error: any) {
      const message = apiErrorMessage(
        error,
        "Something went wrong. Please try again.",
      );
      setApiError(message);
      Alert.alert("Error", message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (id: "walkin" | "home") => {
    setSelected((prev) => (prev === id ? null : id));
  };
  const handleSelectPayment = (id: "upfront" | "deferred") => {
    setSelectedPayment((prev) => (prev === id ? null : id));
  };
  const OPTIONS = [
    {
      id: "walkin",
      title: "Walk-in Studio",
      description: `Visit ${serviceProvider?.businessAddress}`,
      icon: <Ionicons name="location-outline" size={24} color="#F6339A" />,
    },
    {
      id: "home",
      title: "Home Service",
      description: "Stylist comes to your location",
      extraText: "+ ₦2,000 travel fee",
      icon: <Ionicons name="home-outline" size={24} color="#F6339A" />,
    },
  ];
  const PAYMENT_OPTIONS = [
    {
      id: "deferred",
      title: "Reserve Now, Pay Later",
      description: `Book without immediate payment`,
      icon: <Ionicons name="calendar-outline" size={24} color="#F6339A" />,
      rules: [
        "✓ Reserve your slot immediately",
        "✓ Payment due at 60% of booking period",
        "✓ Email reminder sent before payment deadline",
        "✓ Free cancellation before payment deadline",
      ],
      warning: "⚠ After payment: 75% forfeit, 20% refund on cancellation",
    },

    {
      id: "upfront",
      title: "Pay Now (Recommended)",
      description: "Secure your appointment immediately",
      extraText: "+ ₦2,000 travel fee",
      icon: <Ionicons name="card-outline" size={24} color="#00C950" />,
      rules: [
        "✓ Appointment confirmed instantly",
        "✓ 100% refund before 60% period",
        "✓ Free reschedule before 60% period",
      ],
      warning: "⚠ After 60% period: 70% forfeit, 20% refund on cancellation",
    },
  ];

  const toggleSelect = useCallback((id: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      // 🔥 Sync with formData.services
      setFormData((prevForm) => ({
        ...prevForm,
        services: Array.from(next).map((serviceId) => ({
          serviceId,
        })),
      }));

      return next;
    });
  }, []);

  const summary = useMemo(() => {
    if (!serviceProvider?.businessHours) return [];
    return summarizeBusinessHours(serviceProvider.businessHours);
  }, [serviceProvider?.businessHours]);

  const totalDuration = useMemo(() => {
    if (!listings.length || selectedItems.size === 0) return 0;

    return listings.reduce((total, item) => {
      if (selectedItems.has(item._id)) {
        return total + (item.durationMinutes ?? 0);
      }
      return total;
    }, 0);
  }, [listings, selectedItems]);

  const isDisabled = selectedItems.size < 1;
  const totalCost = useMemo(() => {
    return listings.reduce((sum, item) => {
      if (selectedItems.has(item._id)) {
        return sum + item.basePrice;
      }
      return sum;
    }, 0);
  }, [listings, selectedItems]);

  const totalTime = useMemo(() => {
    const totalMinutes = listings.reduce((sum, item) => {
      if (selectedItems.has(item._id)) {
        return sum + item.durationMinutes; // accumulate duration
      }
      return sum;
    }, 0);

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${hours}h ${minutes}m`;
  }, [listings, selectedItems]);
  const isStepValid = useMemo(() => {
    switch (state) {
      case 1:
        return selected !== null; // services selected
      case 2:
        return date !== null && selectedTime !== null; // date selected
      case 3:
        return selectedPayment !== null;
      default:
        return true;
    }
  }, [state, date, selectedTime, selected, selectedPayment]);
  const handleNext = () => {
    if (!isStepValid) return;
    setState((prev) => prev + 1);
  };

  const handleBack = () => {
    setState((prev) => Math.max(1, prev - 1));
  };

  const handleShare = async () => {
    const webUrl = process.env.EXPO_PUBLIC_WEB_URL;
    const slugOrId = serviceProvider?.slug ?? id;
    if (!webUrl) {
      Alert.alert("Sharing unavailable", "This app isn't configured with a web link yet.");
      return;
    }
    try {
      await Share.share({
        message: `Check out ${serviceProvider?.businessName} on Cynderalla: ${webUrl}/vendor/${slugOrId}`,
      });
    } catch {
      // user cancelled or share failed silently
    }
  };

  const handleOpenChat = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    try {
      setOpenChatLoading(true);
      const bookings = await getBookingsForCustomer([
        "pending",
        "confirmed",
        "payment_pending",
        "rescheduled",
        "completed",
      ]);
      const booking = bookings?.find(
        (b: any) => b.providerId?._id === id || b.providerId === id,
      );
      if (!booking) {
        Alert.alert(
          "No Booking Found",
          "You need to book a service with this provider before you can chat.",
        );
        return;
      }
      router.push({
        pathname: "/chat",
        params: {
          bookingId: booking._id,
          providerName: serviceProvider?.businessName,
          serviceType: booking.services?.[0]?.serviceId?.name ?? "Service",
          bookingRef: booking._id,
          avatarUrl: serviceProvider?.images?.[0] ?? "",
        },
      });
    } catch {
      Alert.alert("Error", "Could not open chat. Please try again.");
    } finally {
      setOpenChatLoading(false);
    }
  };
  if (pageLoading || loading) {
    return <ServiceProviderSkeleton />;
  }

  // Load failed (or the provider no longer exists): explain and offer a retry
  // instead of rendering a page that reads from missing data.
  if (!serviceProvider) {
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
          <Ionicons name="storefront-outline" size={40} color="#F6339A" />
          <Text className="text-[17px] text-[#101828] text-center" style={{ fontFamily: "Manrope_700Bold" }}>
            We couldn&apos;t load this provider
          </Text>
          <Text className="text-[14px] text-[#667085] text-center" style={{ fontFamily: "Manrope_400Regular", lineHeight: 20 }}>
            Check your connection and try again.
          </Text>
          <Pressable
            onPress={() => {
              setError(null);
              setReloadKey((k) => k + 1);
            }}
            className="mt-[4px] h-[44px] px-[24px] rounded-[12px] bg-[#F6339A] items-center justify-center"
          >
            <Text className="text-[15px] text-white" style={{ fontFamily: "Manrope_600SemiBold" }}>
              Try again
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const openNow = isOpenNow(serviceProvider?.businessHours);
  return (
    <View
      className="flex flex-1 bg-[#ffffff]"
      // style={{ paddingTop: Platform.OS === "android" ? 0 : 0 }}
    >
      <View className="relative">
        <Image
          source={{ uri: serviceProvider.images?.[0] ?? "" }}
          className="h-[272px] w-full"
        />
        <Pressable
          onPress={() => {
            router.back();
          }}
          className="absolute top-16 left-4 bg-white p-2 rounded-full"
        >
          <Ionicons
            name="chevron-back-outline"
            size={24}
            color="#373636"
            className=""
          />
        </Pressable>
        <Pressable
          onPress={handleShare}
          className="absolute top-16 right-4 bg-white p-2 rounded-full"
        >
          <Ionicons name="share-outline" size={22} color="#373636" />
        </Pressable>
      </View>
      <ScrollView className="pt-2 ">
        {error && (
          <LoadErrorBanner
            onRetry={() => {
              setError(null);
              setReloadKey((k) => k + 1);
            }}
          />
        )}
        <View>
          <View className="flex gap-[8px] px-4 w-full mt-4">
            <View className="flex flex-row justify-between">
              <View className="flex flex-row items-center gap-[4px] flex-shrink">
                <Text
                  className="text-[16px]  text-[#101828]"
                  style={{ fontFamily: "Manrope_600SemiBold" }}
                >
                  {serviceProvider?.businessName}
                </Text>
                {serviceProvider?.isVerified === true && (
                  <Ionicons name="checkmark-circle" size={16} color={colors.pink[500]} />
                )}
              </View>
              {openNow !== null && (
                <View
                  style={{
                    backgroundColor: openNow ? colors.status.successBg : "#F2F4F7",
                    borderRadius: radius.full,
                  }}
                  className="px-[10px] py-[2px]"
                >
                  <Text
                    className="text-[13px]"
                    style={{
                      fontFamily: "Manrope_600SemiBold",
                      color: openNow ? colors.status.success : "#667085",
                    }}
                  >
                    {openNow ? "Open now" : "Closed now"}
                  </Text>
                </View>
              )}
            </View>

            <View className="flex flex-row gap-[8px] items-center w-full flex-wrap">
              <Ionicons name="location-outline" size={16} color="#4A5565" />
              <Text
                className="text-[14px] text-[#4A5565]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                {serviceProvider?.businessAddress}
              </Text>
            </View>

            {summary.map((line) => (
              <Text
                key={line}
                className="text-[14px] text-[#4A5565]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                {line}
              </Text>
            ))}

            <View className="flex flex-row gap-[12px]  ">
              <Text
                className="text-[13px]  text-[#8C8C8C]"
                style={{ fontFamily: "Manrope_600SemiBold" }}
              >
                Walk-in-studio
              </Text>
              <View className="bg-[#D1D5DC] h-[16px] w-[2px]"></View>

              <Text
                className="text-[14px] text-[#8C8C8C]"
                style={{ fontFamily: "Manrope_600SemiBold" }}
              >
                Home Service
              </Text>
            </View>

            <View className="flex flex-row gap-[12px] justify-between w-full">
              <Pressable
                onPress={handleOpenChat}
                disabled={openChatLoading}
                className="rounded-[42px] h-[44px] flex items-center justify-center px-[12px] flex-row gap-[8px]"
                style={{
                  backgroundColor: colors.status.success,
                  opacity: openChatLoading ? 0.6 : 1,
                }}
              >
                {openChatLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Ionicons name="chatbubble-outline" size={16} color="white" />
                    <Text
                      className="text-[16px]  text-[#ffffff]"
                      style={{ fontFamily: "Manrope_600SemiBold" }}
                    >
                      Open chat
                    </Text>
                  </>
                )}
              </Pressable>
              {user ? (
                <Button
                  disabled={isDisabled}
                  onPress={() => setSheetVisible(true)}
                  style={{ flex: 1 }}
                >
                  {isDisabled ? "Select a service" : "Book Now"}
                </Button>
              ) : (
                <Button onPress={() => router.push("/login")} style={{ flex: 1 }}>
                  Log in to book
                </Button>
              )}
            </View>
            {/* Real figures only: experience, rating and services offered. */}
            <View className="bg-[#FFF1F9] mt-6 py-[14px] px-[8px] rounded-[16px] flex flex-row items-center">
              <View className="flex-1 items-center gap-[4px]">
                <Text
                  className="text-[16px] text-[#101828]"
                  style={{ fontFamily: "Manrope_700Bold" }}
                >
                  {serviceProvider?.experience ? `${serviceProvider.experience} yrs` : "—"}
                </Text>
                <Text
                  className="text-[12px] text-[#667085]"
                  style={{ fontFamily: "Manrope_500Medium" }}
                >
                  Experience
                </Text>
              </View>
              <View className="w-[1px] h-[32px] bg-[#FBCFE8]" />
              <View className="flex-1 items-center gap-[4px]">
                <Text
                  className="text-[16px] text-[#101828]"
                  style={{ fontFamily: "Manrope_700Bold" }}
                >
                  {serviceProvider?.rating ? `★ ${Number(serviceProvider.rating).toFixed(1)}` : "New"}
                </Text>
                <Text
                  className="text-[12px] text-[#667085]"
                  style={{ fontFamily: "Manrope_500Medium" }}
                >
                  {serviceProvider?.totalRatings ? `${serviceProvider.totalRatings} reviews` : "No reviews yet"}
                </Text>
              </View>
              <View className="w-[1px] h-[32px] bg-[#FBCFE8]" />
              <View className="flex-1 items-center gap-[4px]">
                <Text
                  className="text-[16px] text-[#101828]"
                  style={{ fontFamily: "Manrope_700Bold" }}
                >
                  {listings?.length ?? 0}
                </Text>
                <Text
                  className="text-[12px] text-[#667085]"
                  style={{ fontFamily: "Manrope_500Medium" }}
                >
                  Services
                </Text>
              </View>
            </View>
            <View className="bg-[#0000001A] h-[2px]"></View>
            <View className="flex flex-col gap-[16px]">
              <TabButtons
                tabs={tabs}
                activeTab={activeTab}
                onChangeTab={setActiveTab}
              />
              {activeTab === 0 && (
                <View className="mb-24">
                  <Text
                    className="text-[12px] text-[#585757] "
                    style={{ fontFamily: "Manrope_600SemiBold" }}
                  >
                    {serviceProvider?.businessDescription}
                  </Text>
                  <Text
                    className="text-[12px] text-[#585757] mt-2"
                    style={{ fontFamily: "Manrope_700Bold" }}
                  >
                    What we do
                  </Text>
                  <View className="mb-10">
                    {listings.map((list, index) => (
                      <View
                        key={index}
                        className="border-[#B2B1B1] mt-4 border-[1px] self-start px-[16px] py-[8px] rounded-[16px]"
                      >
                        <Text
                          className="text-[12px] text-[#585757] "
                          style={{ fontFamily: "Manrope_600SemiBold" }}
                        >
                          {list?.name}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
              {activeTab === 2 && (
                <View className="flex flex-col gap-[16px]">
                  <View className="bg-[#0000001A] h-[2px]"></View>

                  <View className="flex flex-col gap-[16px]">
                    <FlatList
                      scrollEnabled={false}
                      data={listings}
                      keyExtractor={(item) => item._id}
                      contentContainerStyle={{ gap: 16 }}
                      renderItem={({ item }) => (
                        <ServiceDetails
                          title={item.name}
                          time={item.durationMinutes}
                          image={item.image}
                          description={item.description}
                          price={item.basePrice}
                          isSelected={selectedItems.has(item._id)}
                          onPress={() => toggleSelect(item._id)}
                        />
                      )}
                      ListFooterComponent={<View style={{ height: 96 }} />}
                      showsVerticalScrollIndicator={false}
                      ListEmptyComponent={
                        <EmptyList message="No service available" />
                      }
                    />
                  </View>
                </View>
              )}
              {activeTab === 3 && (
                <View className="flex flex-col gap-[16px]">
                  <View className="bg-[#0000001A] h-[2px]"></View>
                  {productsLoading ? (
                    <View className="items-center py-8">
                      <ActivityIndicator size="small" color="#FF6EC7" />
                    </View>
                  ) : (
                    <View className="flex-row flex-wrap justify-between gap-y-[16px]">
                      {(products ?? []).map((product: any) => (
                        <Pressable
                          key={product.id ?? product._id}
                          onPress={() => router.push(`/product/${product.id ?? product._id}`)}
                          style={{ width: "47%" }}
                        >
                          <View className="rounded-[14px] overflow-hidden bg-[#FFF8FB]">
                            <Image
                              source={{ uri: product.coverImage }}
                              className="w-full h-[130px]"
                              resizeMode="contain"
                            />
                          </View>
                          <Text
                            className="text-[13px] text-[#101828] mt-[6px]"
                            numberOfLines={1}
                            style={{ fontFamily: "Manrope_600SemiBold" }}
                          >
                            {product.title}
                          </Text>
                          <Text
                            className="text-[13px] text-[#FF6EC7]"
                            style={{ fontFamily: "Manrope_700Bold" }}
                          >
                            ₦{formatNumberToThousands(product.price)}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      {selectedItems.size > 0 && (
        <View className="absolute bottom-0 left-0 right-0 bg-white pt-[22px] pb-[32px] px-[20px] border-t border-gray-200 flex-row justify-between items-center">
          <View className="flex flex-col gap-[4px]">
            <Text className="text-[14px] font-bold text-[#4A5565]">
              {selectedItems.size} service selected
            </Text>
            <View className="flex flex-row gap-[8px] items-center ">
              <Ionicons name="time-outline" size={16} color="#4A5565" />
              <Text
                className="text-[14px] text-[#4A5565]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                {totalDuration} mins
              </Text>
            </View>
          </View>

          {user ? (
            <Button onPress={() => setSheetVisible(true)}>Book Now</Button>
          ) : (
            <Button onPress={() => router.push("/login")}>Log in to book</Button>
          )}
        </View>
      )}
      <StatusModal
        visible={showSuccess}
        type="success"
        title="Success"
        message="Service Booked Successfully."
        buttonText="Continue"
        onClose={() => setShowSuccess(false)}
      />
      <BottomSheet
        state={state}
        visible={isSheetVisible}
        onClose={() => setSheetVisible(false)}
        title={
          state === 1
            ? "Select Service Type"
            : state === 2
              ? "Choose Date & Time"
              : state === 3
                ? "Payment Option"
                : state === 4
                  ? "Review Booking"
                  : ""
        }
        maxHeight={0.94}
        footer={
          <View className="flex flex-row gap-[12px]">
            {state > 1 && (
              <Pressable
                onPress={handleBack}
                style={{ borderColor: colors.pink[500] }}
                className="flex-1 h-[48px] rounded-[42px] border
                 flex flex-row justify-center items-center gap-[8px]"
              >
                <Ionicons name="chevron-back-outline" size={20} color={colors.pink[500]} />
                <Text style={{ color: colors.pink[500] }}>Back</Text>
              </Pressable>
            )}

            <Pressable
              disabled={!isStepValid}
              onPress={state < 4 ? handleNext : handleSubmit}
              style={({ pressed }) => [
                {
                  backgroundColor: isStepValid ? colors.pink[500] : colors.pink[200],
                },
                isStepValid && pressed && { opacity: 0.8 },
              ]}
              className="flex-1 h-[48px] rounded-[42px] flex flex-row justify-center items-center gap-[8px]"
            >
              <Text className="text-white text-center">
                {state === 4 ? "Confirm" : "Continue"}
              </Text>
              <Ionicons name="chevron-forward-outline" size={20} color="white" />
            </Pressable>
          </View>
        }
      >
        {state === 1 && (
          <View className="flex flex-col gap-[12px] mt-4">
            <View className="bg-[#F9FAFB] p-[16px] flex flex-col gap-[8px] rounded-[10px]">
              <Text
                className="text-[#4A5565] font-[400] text-[14px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                You have selected {selectedItems.size} service(s)
              </Text>
              <Text
                className="text-[#101828] font-[400] text-[16px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                ₦ {formatNumberToThousands(totalCost)}
              </Text>
            </View>
            <Text
              className="text-[#101828] font-[400] text-[16px]"
              style={{ fontFamily: "Manrope_400Regular" }}
            >
              Where would you like your service?
            </Text>
            <View className="flex flex-col gap-[8px]">
              {OPTIONS.map((option) => (
                <ServiceOptionCard
                  key={option.id}
                  title={option.title}
                  description={option.description}
                  extraText={option.extraText}
                  icon={option.icon}
                  selected={selected === option.id}
                  onPress={() => handleSelect(option.id as "walkin" | "home")}
                />
              ))}
            </View>
          </View>
        )}
        {state === 2 && (
          <View>
            <CalendarPicker
              value={date}
              onSelect={(d) => setDate(d)}
              availableDates={availableDates}
              loading={datesLoading}
            />
            {date && (
              <TimeSlotGrid
                value={selectedTime}
                onSelect={(time) => setSelectedTime(time)}
                slots={availableTimes}
                loading={timesLoading}
              />
            )}
            {!date && !datesLoading && (
              <View style={{ padding: 16, alignItems: "center" }}>
                <Text style={{ color: "#9CA3AF", fontSize: 13 }}>
                  Select an available date to see time slots.
                </Text>
              </View>
            )}
          </View>
        )}
        {state === 3 && (
          <View>
            <View className="flex flex-col gap-[8px] my-4">
              <View className="mb-4 flex-col gap-[8px]">
                {PAYMENT_OPTIONS.map((option) => (
                  <PaymentOptionCard
                    id={option.id}
                    key={option.id}
                    title={option.title}
                    description={option.description}
                    warning={option.warning}
                    icon={option.icon}
                    rules={option.rules}
                    selected={selectedPayment === option.id}
                    onPress={() =>
                      handleSelectPayment(option.id as "upfront" | "deferred")
                    }
                  />
                ))}
              </View>
              <InfoCard
                icon={<Ionicons name="information-circle-outline" size={20} color="#6A7282" />}
                title={"Important Information"}
                rules={[
                  "• All communication must be done via platform chat room",
                  "• Service charge: 5% of total amount",
                  "• Provider cancellation after 60%: Full refund (provider pays 5% fee)",
                  "• Emergency situations: Contact Cyndarrella support",
                ]}
              />
            </View>
          </View>
        )}
        {state === 4 && (
          <View className="flex flex-col gap-[24px] mt-4">
            <View className="flex flex-col gap-[12px]">
              <Text
                className="text-[#101828]  text-[16px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                Selected Services
              </Text>
              <FlatList
                scrollEnabled={false}
                data={listings.filter((item) => selectedItems.has(item._id))}
                keyExtractor={(item) => item._id}
                contentContainerStyle={{ gap: 16 }}
                renderItem={({ item }) => (
                  <SelectedService
                    title={item.name}
                    time={item.durationMinutes}
                    image={item.image}
                    description={item.description}
                    price={item.basePrice}
                    isSelected={selectedItems.has(item._id)}
                  />
                )}
                showsVerticalScrollIndicator={false}
              />
            </View>
            <View className="flex flex-col gap-[12px]">
              <Text
                className="text-[#101828]  text-[16px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                Booking Details
              </Text>
              <View className="rounded-[10px] bg-[#F9FAFB] p-[16px] flex flex-col gap-[12px]">
                <InfoRowText
                  icon={
                    <Ionicons
                      name="location-outline"
                      size={20}
                      color="#6A7282"
                    />
                  }
                  label="Location"
                  value={serviceProvider?.businessAddress}
                />
                <InfoRowText
                  icon={<Ionicons name="calendar-outline" size={20} color="#6A7282" />}
                  label="Date & Time"
                  value={`${date}  ${selectedTime ? to12h(selectedTime) : ""}`}
                />
                <InfoRowText
                  icon={
                    <Ionicons
                      name="time-outline"
                      size={20}
                      color="#6A7282"
                    />
                  }
                  label="Duration"
                  value={totalTime}
                />
              </View>
            </View>
            <View className="flex flex-col gap-[12px]">
              <Text
                className="text-[#101828]  text-[16px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                Price Breakdown
              </Text>
              <View className="rounded-[10px] bg-[#F9FAFB] p-[16px] flex flex-col gap-[8px]">
                <View className="flex flex-row items-center justify-between">
                  <Text
                    className="text-[#4A5565]  text-[14px]"
                    style={{ fontFamily: "Manrope_400Regular" }}
                  >
                    Services
                  </Text>
                  <Text
                    className="text-[#101828]  text-[14px]"
                    style={{ fontFamily: "Manrope_400Regular" }}
                  >
                    ₦ {formatNumberToThousands(totalCost)}
                  </Text>
                </View>
                <View className="flex flex-row items-center justify-between">
                  <Text
                    className="text-[#4A5565]  text-[14px]"
                    style={{ fontFamily: "Manrope_400Regular" }}
                  >
                    Service charge (5%)
                  </Text>
                  <Text
                    className="text-[#101828]  text-[14px]"
                    style={{ fontFamily: "Manrope_400Regular" }}
                  >
                    ₦ {formatNumberToThousands(getPercentage(totalCost, 5))}
                  </Text>
                </View>
                <View className="flex flex-row items-center justify-between pt-[8px] border-[#0000001A] border-t-[1px]">
                  <Text
                    className="text-[#101828]  text-[16px]"
                    style={{ fontFamily: "Manrope_400Regular" }}
                  >
                    Total
                  </Text>
                  <Text
                    className="text-[#101828]  text-[16px]"
                    style={{ fontFamily: "Manrope_400Regular" }}
                  >
                    ₦
                    {formatNumberToThousands(
                      totalCost + getPercentage(totalCost, 5),
                    )}
                  </Text>
                </View>
              </View>
            </View>
            <View className="bg-[#FDF2F8] border-[#FCCEE8] border-[1px] rounded-[10px] p-[16px]">
              <Text
                className="text-[#4A5565]  text-[14px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                Payment Method
              </Text>
              <Text
                className="text-[#101828]  text-[16px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                {selectedPayment === "upfront"
                  ? "Pay Now"
                  : "Reserve Now, Pay Later "}
              </Text>
            </View>
            <View className="bg-[#FEFCE8] border-[#FFF085] border-[1px] rounded-[10px] p-[16px] gap-[8px]">
              <Text
                className="text-[#4A5565]  text-[14px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                ⚠ Please Note:
              </Text>
              <Text
                className="text-[#101828]  text-[16px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                By confirming this booking, you agree to Adella&apos;s
                cancellation policy and terms of service. All communications
                regarding this booking must be done through the platform chat
                room to ensure transaction security.
              </Text>
            </View>
          </View>
        )}
      </BottomSheet>
    </View>
  );
}
const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 10,
  },
  hList: {
    marginTop: 10,
    backgroundColor: "white",
    paddingVertical: 10,
    borderRadius: 4,
  },
  sectionTitle: {
    fontFamily: "Manrope_600SemiBold",
    fontSize: 16,
  },
  sectionAction: {
    fontFamily: "Manrope_600SemiBold",
    fontSize: 12,
    color: "#FF6EC7",
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 100,
    borderColor: "#FF6EC7",
    borderWidth: 1,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
});
