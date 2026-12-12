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
  ActivityIndicator,
  StatusBar,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import PromoBanner from "@/components/PromoBanner";
import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import * as Location from "expo-location";
import {
  getRiderOrders,
  updateRiderOrderStatus,
  updateRiderLocation,
  getVendorOrders,
  markOrderAsPackaged,
} from "@/services/api/request";
// import { EmptyList } from "@/components/reusables";
import {
  getCategories,
  getProducts,
  getServiceCategories,
  getServiceProvider,
  getServiceProviderBookingStats,
  getServiceProviderDetailedStats,
  getServiceProviders,
  getServiceProviderStats,
  getUpcomingBookings,
} from "@/services/api/request";
import {
  AppModal,
  ContactCustomerModal,
  DetailedStatsBody,
  DownloadReportsBody,
  EmptyList,
  filterItemsWithNullParent,
  formatNumberToThousands,
  formatShortDate,
  getGreeting,
  InfoRow,
  PerformanceCard,
  QuickActions,
  SectionHeader,
  StatCard,
  StatCardTwo,
} from "@/components/reusables";
import { BookingStatsData, Category, ProductPropsType } from "@/types/type";
import {
  Product,
  Listing,
  ProductCategory,
  Booking,
  ServiceCategory,
  UpcomingBooking,
} from "@/components/flatListItems/items";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, Link, router } from "expo-router";
import { DrawerActions } from "@react-navigation/native";
import type { DrawerNavigationProp } from "@react-navigation/drawer";
import type { ParamListBase } from "@react-navigation/native";
import { useAuth } from "@/components/AuthContext";
import * as WebBrowser from "expo-web-browser";

// Product vendors (business accounts with no service-provider profile) manage
// products, payouts and settings on the web vendor dashboard.
const VENDOR_DASHBOARD_URL = "https://admin.adellastyle.com";
import { colors, radius, shadow, spacing } from "@/constants/theme";
import { Skeleton } from "@/components/ui/Skeleton";
import { naira, statusLabel } from "@/helpers/format";
import { LoadErrorBanner } from "@/components/ui/LoadErrorBanner";

function HomeSkeleton() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface.page, paddingTop: Platform.OS === "android" ? 10 : 0 }}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Skeleton width={40} height={40} radius={radius.full} />
          <Skeleton width={100} height={28} />
          <Skeleton width={40} height={40} radius={radius.full} />
        </View>
      </View>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.lg, gap: spacing.lg }}>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Skeleton height={48} radius={radius.md} style={{ flex: 1 }} />
          <Skeleton width={48} height={48} radius={radius.full} />
        </View>
        <Skeleton height={160} radius={radius.lg} />
        <View style={{ gap: spacing.sm }}>
          <Skeleton width={160} height={20} />
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={{ alignItems: "center", gap: spacing.xs }}>
                <Skeleton width={64} height={64} radius={radius.full} />
                <Skeleton width={56} height={12} />
              </View>
            ))}
          </View>
        </View>
        <View style={{ gap: spacing.sm }}>
          <Skeleton width={160} height={20} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.md }}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} width="47%" height={180} radius={radius.lg} />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

// A vendor sub-order has no stored total, so add up its cart lines.
const vendorOrderTotal = (order: any): number => {
  if (typeof order?.totalAmount === "number") return order.totalAmount;
  return (order?.cart ?? []).reduce(
    (sum: number, line: any) =>
      sum + (Number(line?.product?.price) || 0) * (Number(line?.count) || 0),
    0,
  );
};

export default function Tab() {
  const profilepix = require("@/assets/images/profilePhoto.jpg");
  const logo = require("@/assets/images/adella-icon-black.png");
  const { user, isAuthenticated, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [openDownload, setOpenDownload] = useState(false);
  const [openStats, setOpenStats] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [upcoming, setUpcoming] = useState<any[]>([]);
  const [serviceProvicders, setServicProviders] = useState<any[]>([]);
  const [bookingStats, setBookingStats] = useState<any>([]);
  const [detailedStats, setDetailedStats] = useState<any>();
  const [booking, setBooking] = useState<any>();
  const [serviceCategories, setServiceCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<any>(null);
  const [stats, setStats] = useState<BookingStatsData>({
    cancelledBookings: 0,
    completedBookings: 0,
    pendingBookings: 0,
    rating: 0,
    totalBookings: 0,
    totalRatings: 0,
    totalRevenue: 0,
    totalServices: 0,
  });

  const navigation = useNavigation<DrawerNavigationProp<ParamListBase>>();

  const [state, setState] = useState<"overview" | "bookings" | "orders" | "analytics">(
    "overview",
  );
  const [filter, setFilter] = useState<
    "all" | "upcoming" | "completed" | "cancelled"
  >("all");
  // True for a business account that sells products but has no
  // service-provider profile: they only get the Orders view here.
  const [isProductVendor, setIsProductVendor] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bumped by "Try again" to re-run the loading effect.
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "bookings", label: "Bookings" },
    { key: "orders", label: "Orders" },
    { key: "analytics", label: "Analytics" },
  ];
  const bookingTabs = [
    { key: "all", label: "All" },
    { key: "upcoming", label: "Upcoming" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
  ];
  const limit = 10;

  useEffect(() => {
    const loadCustomerData = async () => {
      try {
        setLoading(true);
        const [catRes, servCatRes, prodRes, listRes] = await Promise.all([
          getCategories(),
          getServiceCategories(),
          getProducts(limit),
          getServiceProviders(),
        ]);
        setCategories(catRes);
        setServiceCategories(servCatRes);
        setProducts(prodRes);
        setServicProviders(listRes);
      } catch (err: any) {
        setError(err?.message);
      } finally {
        setLoading(false);
      }
    };

    const loadVendorData = async () => {
      try {
        setLoading(true);
        setError(null);

        // 1) run this first. A 404 means a product vendor, not a provider.
        let provider: any;
        try {
          provider = await getServiceProvider();
        } catch (e: any) {
          if (e?.response?.status === 404) {
            setIsProductVendor(true);
            setState("orders");
            return;
          }
          throw e;
        }
        setIsProductVendor(false);
        if (!provider?.id) {
          throw new Error("Service provider ID not found");
        }

        // 2) now run the rest using provider.id
        const [bookings, providerStats, bookingStats, detailedStats] =
          await Promise.all([
            getUpcomingBookings(provider.id),
            getServiceProviderStats(provider.id),
            getServiceProviderBookingStats(provider.id),
            getServiceProviderDetailedStats(provider.id),
          ]);

        // 3) set states
        setUpcoming(bookings);
        setStats(providerStats);
        setBookingStats(bookingStats);
        setDetailedStats(detailedStats);
      } catch (err: any) {
        setError(err?.message ?? "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    if (!user || user?.role === "customer") {
      loadCustomerData();
    } else if (user?.role === "businessOwner") {
      loadVendorData();
    }
  }, [user?.id, user?.role, reloadKey]);

  useEffect(() => {}, []);
  // --- Memoized Derived Data ---
  const subCategories = useMemo(
    () => filterItemsWithNullParent(categories ?? []),
    [categories],
  );

  const featuredProducts = useMemo(
    () => products?.data?.slice(-6) ?? [],
    [products],
  );

  // --- Memoized Renderers for FlatLists ---
  const renderServiceItem = useCallback(
    ({ item }: { item: Category }) => (
      <ServiceCategory title={item.name} image={item.image} />
    ),
    [],
  );

  const renderCategoryItem = useCallback(
    ({ item }: { item: Category }) => (
      <ProductCategory id={item.id} title={item.name} image={item.image} />
    ),
    [],
  );

  const renderListing = useCallback(
    ({ item }: any) => (
      <Listing
        name={item.businessName}
        rating={item.rating ?? 0}
        totalRatings={item.totalRatings ?? 0}
        image={item.images?.[0]}
        id={item._id ?? item.id}
        address={item.businessAddress}
      />
    ),
    [],
  );

  const renderProduct = useCallback(
    ({ item }: { item: ProductPropsType }) => (
      <Product
        id={item.id}
        title={item.title}
        image={item.coverImage}
        description={item.description}
        price={item.price}
        averageRating={item.averageRating}
      />
    ),
    [],
  );

  const openDrawer = () => {
    navigation.dispatch(DrawerActions.openDrawer());
  };
  const handleOpenModal = () => {
    setOpen(true);
  };
  const mappedStats = useMemo(() => {
    if (!detailedStats) return null;

    const stats = detailedStats;

    return {
      thisWeek: [
        { label: "Revenue", value: naira(stats.thisWeek.revenue) },
        { label: "Bookings", value: `${stats.thisWeek.bookings}` },
        { label: "New Customers", value: `${stats.thisWeek.newCustomers}` },
        {
          label: "Avg Rating",
          value: `${stats.thisWeek.avgRating}`,
          showStar: true,
        },
      ],
      thisMonth: [
        {
          label: "Revenue",
          value: naira(stats.thisMonth.revenue),
          changeText: `${stats.thisMonth.revenueGrowth}%`,
          changeTone:
            stats.thisMonth.revenueGrowth >= 0
              ? ("up" as const)
              : ("down" as const),
        },
        {
          label: "Bookings",
          value: `${stats.thisMonth.bookings}`,
          changeText: `${stats.thisMonth.bookingsGrowth}%`,
          changeTone:
            stats.thisMonth.bookingsGrowth >= 0
              ? ("up" as const)
              : ("down" as const),
        },
        {
          label: "Completion Rate",
          value: `${stats.thisMonth.completionRate}%`,
        },
      ],
      allTime: [
        { label: "Total Revenue", value: naira(stats.allTime.totalRevenue) },
        { label: "Total Bookings", value: `${stats.allTime.totalBookings}` },
        { label: "Total Customers", value: `${stats.allTime.totalCustomers}` },
      ],
    };
  }, [detailedStats]);
  // ─── Rider deliveries tab ───────────────────────────────────────────────
  // Claimed orders start in transit; riders never hold pending orders.
  const [riderFilter, setRiderFilter] = useState("shipped");
  const [riderOrders, setRiderOrders] = useState<any[]>([]);
  const [riderLoading, setRiderLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const RIDER_STATUS_FILTERS = [
    { key: "shipped", label: "In Transit" },
    { key: "delivered", label: "Delivered" },
  ];
  const RIDER_NEXT_STATUS: Record<string, { label: string; value: string }> = {
    pending: { label: "Mark Picked Up", value: "shipped" },
    shipped: { label: "Mark Delivered", value: "delivered" },
  };
  const RIDER_STATUS_COLOR: Record<string, string> = {
    pending: "#F59E0B",
    shipped: "#8B5CF6",
    delivered: "#10B981",
  };

  // --- Vendor product orders ---
  const [vendorOrders, setVendorOrders] = useState<any[]>([]);
  const [vendorOrdersLoading, setVendorOrdersLoading] = useState(false);
  const [packagingId, setPackagingId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<"all" | "pending" | "packaged" | "shipped" | "delivered">("all");
  const ORDER_STATUS_COLOR: Record<string, string> = {
    pending: "#F59E0B",
    packaged: "#8B5CF6",
    shipped: "#3B82F6",
    delivered: "#10B981",
  };
  const ORDER_STATUS_FILTERS = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "packaged", label: "Packaged" },
    { key: "shipped", label: "Shipped" },
    { key: "delivered", label: "Delivered" },
  ];

  useEffect(() => {
    if (user?.role !== "rider") return;
    let sub: Location.LocationSubscription | null = null;
    const start = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 30000,
          distanceInterval: 50,
        },
        (loc) => {
          updateRiderLocation(loc.coords.latitude, loc.coords.longitude).catch(
            () => {},
          );
        },
      );
    };
    start();
    return () => {
      sub?.remove();
    };
  }, [user?.role]);

  const fetchRiderOrders = useCallback(async () => {
    if (!user?.id || user.role !== "rider") return;
    try {
      setRiderLoading(true);
      const res = await getRiderOrders(user.id, riderFilter);
      setRiderOrders((res as any).data ?? []);
    } catch {
      setRiderOrders([]);
    } finally {
      setRiderLoading(false);
    }
  }, [user?.id, user?.role, riderFilter]);

  useEffect(() => {
    fetchRiderOrders();
  }, [fetchRiderOrders]);

  useEffect(() => {
    if (user?.role !== "businessOwner" || state !== "orders") return;
    const fetchVendorOrders = async () => {
      try {
        setVendorOrdersLoading(true);
        const res = await getVendorOrders();
        setVendorOrders(Array.isArray(res) ? res : []);
      } catch {
        setVendorOrders([]);
      } finally {
        setVendorOrdersLoading(false);
      }
    };
    fetchVendorOrders();
  }, [user?.role, state]);

  const handleMarkPackaged = async (orderId: string) => {
    try {
      setPackagingId(orderId);
      await markOrderAsPackaged(orderId);
      setVendorOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: "packaged" } : o)),
      );
    } catch {
      Alert.alert("Error", "Failed to mark order as packaged.");
    } finally {
      setPackagingId(null);
    }
  };

  const filteredVendorOrders = useMemo(() => {
    if (orderFilter === "all") return vendorOrders;
    return vendorOrders.filter((o) => o.status === orderFilter);
  }, [vendorOrders, orderFilter]);

  const filteredBookings = useMemo(() => {
    if (filter === "all") return upcoming;
    if (filter === "upcoming") return upcoming.filter((b) => b.status === "pending" || b.status === "confirmed");
    return upcoming.filter((b) => b.status === filter);
  }, [upcoming, filter]);

  const handleRiderStatusUpdate = async (
    orderId: string,
    nextStatus: string,
  ) => {
    try {
      setUpdatingId(orderId);
      await updateRiderOrderStatus(orderId, nextStatus);
      await fetchRiderOrders();
    } catch {
      Alert.alert("Error", "Failed to update order status.");
    } finally {
      setUpdatingId(null);
    }
  };

  if (user?.role === "rider") {
    return (
      <SafeAreaView
        className="flex-1 bg-[#FFF8FB]"
        style={{ paddingTop: Platform.OS === "android" ? 10 : 0 }}
      >
        <View className="px-4 py-3 flex flex-row justify-between items-center border-b border-[#F3F3F3]">
          <Text
            className="text-[20px] text-[#050404]"
            style={{ fontFamily: "Manrope_700Bold" }}
          >
            My Deliveries
          </Text>
        </View>
        <View className="mx-4 mt-3 mb-3 flex flex-row p-[2px] border border-[#FFD2EE59] bg-[#FFF1F9] rounded-[6px]">
          {RIDER_STATUS_FILTERS.map((f) => (
            <Pressable
              key={f.key}
              onPress={() => setRiderFilter(f.key)}
              className={`flex-1 py-[6px] rounded-[6px] ${riderFilter === f.key ? "bg-[#FF6EC7]" : "bg-transparent"}`}
            >
              <Text
                className={`text-center text-[13px] ${riderFilter === f.key ? "text-white" : "text-[#373636]"}`}
                style={{ fontFamily: "Manrope_600SemiBold" }}
              >
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>
        {riderLoading ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#FF6EC7" />
          </View>
        ) : (
          <FlatList
            data={riderOrders}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
            onRefresh={fetchRiderOrders}
            refreshing={riderLoading}
            ListEmptyComponent={
              <EmptyList
                message={`No ${riderFilter === "shipped" ? "in-transit" : riderFilter} deliveries`}
              />
            }
            renderItem={({ item }) => {
              const images =
                item.cart
                  ?.map((c: any) => c.product?.images?.[0])
                  .filter(Boolean) ?? [];
              const next = RIDER_NEXT_STATUS[item.status];
              const statusColor = RIDER_STATUS_COLOR[item.status] ?? "#6B7280";
              return (
                <View
                  className="bg-white rounded-[12px] mb-3 overflow-hidden"
                  style={{
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.08,
                    shadowRadius: 4,
                    elevation: 3,
                  }}
                >
                  <View className="flex flex-row items-center justify-between px-4 pt-4 pb-2">
                    <View>
                      <Text
                        className="text-[13px] text-[#050404]"
                        style={{ fontFamily: "Manrope_700Bold" }}
                      >
                        Order {item.orderId}
                      </Text>
                      <Text
                        className="text-[11px] text-[#585757] mt-[2px]"
                        style={{ fontFamily: "Manrope_400Regular" }}
                      >
                        {item.cart?.length ?? 0} item
                        {(item.cart?.length ?? 0) !== 1 ? "s" : ""}
                      </Text>
                    </View>
                    <View
                      className="px-3 py-1 rounded-full"
                      style={{ backgroundColor: statusColor + "20" }}
                    >
                      <Text
                        className="text-[11px] capitalize"
                        style={{
                          color: statusColor,
                          fontFamily: "Manrope_600SemiBold",
                        }}
                      >
                        {statusLabel(item.status)}
                      </Text>
                    </View>
                  </View>
                  {images.length > 0 && (
                    <View className="flex flex-row gap-[6px] px-4 pb-3">
                      {images.slice(0, 4).map((uri: string, idx: number) => (
                        <View
                          key={idx}
                          className="w-[48px] h-[48px] rounded-[8px] overflow-hidden bg-[#F3F3F3]"
                        >
                          <Image
                            source={{ uri }}
                            style={{ width: "100%", height: "100%" }}
                            resizeMode="cover"
                          />
                        </View>
                      ))}
                    </View>
                  )}
                  <View className="flex flex-row items-center justify-between px-4 py-3 border-t border-[#F3F3F3]">
                    <Text
                      className="text-[12px] text-[#585757]"
                      style={{ fontFamily: "Manrope_400Regular" }}
                      numberOfLines={2}
                    >
                      {item.deliveryAddress}
                    </Text>
                    {next && (
                      <Pressable
                        onPress={() =>
                          handleRiderStatusUpdate(item.id, next.value)
                        }
                        disabled={updatingId === item.id}
                        className="bg-[#F6339A] ml-2 px-3 py-[8px] rounded-[8px] flex flex-row items-center gap-[4px]"
                        style={{ opacity: updatingId === item.id ? 0.6 : 1 }}
                      >
                        {updatingId === item.id ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : null}
                        <Text
                          className="text-white text-[12px]"
                          style={{ fontFamily: "Manrope_600SemiBold" }}
                        >
                          {next.label}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            }}
          />
        )}
      </SafeAreaView>
    );
  }
  // ────────────────────────────────────────────────────────────────────────

  if (loading) return <HomeSkeleton />;

  return (
    <SafeAreaView
      className="flex-1 bg-[#FFF8FB]"
      style={{ paddingTop: Platform.OS === "android" ? 10 : 0 }}
    >
      <StatusBar barStyle="dark-content" />
      <View
        className={`px-4 flex flex-col gap-[12px] ${!user || user.role === "customer" ? "" : "border-[#aaaaaa] border-b-[1px] pb-3"}`}
      >
        <View className="flex flex-row justify-between items-center pt-[8px] ">
          <Pressable onPress={openDrawer}>
            <View style={[styles.iconBtn]}>
              <Ionicons name="menu" size={24} color="#FF6EC7" />
            </View>
          </Pressable>

          <View className="flex flex-row justify-center items-center gap-2">
            <Image source={logo} style={{ width: 28, height: 28 }} />
            <Text
              style={{ fontFamily: "Manrope_700Bold" }}
              className="text-[18px] text-[#050404]"
            >
              Adella
            </Text>
          </View>

          {!user || user.role === "customer" ? (
            <Image source={profilepix} className="h-[40px] w-[40px]" />
          ) : (
            <Ionicons name="notifications-outline" size={24} color="black" />
          )}
        </View>
        {user && user.role === "businessOwner" && (
          <View className="flex flex-col gap-[24px]">
            <View className="flex flex-col gap-[4px]">
              <Text
                className="text-[#6A7282] text-[14px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                {getGreeting()}
              </Text>
              <Text
                className="text-[#101828] text-[16px]"
                style={{ fontFamily: "Manrope_400Regular" }}
              >
                Hi, {user?.fullName} !
              </Text>
            </View>
            {isProductVendor && (
              <View
                className="bg-white rounded-[12px] p-4 flex flex-col gap-[10px] border border-[#FCE7F3]"
              >
                <Text
                  className="text-[#101828] text-[15px]"
                  style={{ fontFamily: "Manrope_600SemiBold" }}
                >
                  Manage your shop on the web
                </Text>
                <Text
                  className="text-[#4A5565] text-[13px]"
                  style={{ fontFamily: "Manrope_400Regular" }}
                >
                  Here you can see and pack your orders. Add products, manage
                  payouts and update your shop on the vendor dashboard.
                </Text>
                <Pressable
                  onPress={() => WebBrowser.openBrowserAsync(VENDOR_DASHBOARD_URL)}
                  className="bg-[#F6339A] rounded-[8px] h-[40px] items-center justify-center"
                >
                  <Text
                    className="text-white text-[14px]"
                    style={{ fontFamily: "Manrope_600SemiBold" }}
                  >
                    Open vendor dashboard
                  </Text>
                </Pressable>
              </View>
            )}
            <View className="flex flex-row gap-[8px]">
              {(isProductVendor ? [] : tabs).map((tab) => {
                const active = state === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setState(tab.key as any)}
                    className={`rounded-[10px] h-[36px] px-[12px] flex items-center justify-center ${
                      active ? "bg-[#F6339A]" : "bg-[#F3F4F6]"
                    }`}
                  >
                    <Text
                      className={`text-[14px] ${
                        active ? "text-[#ffffff]" : "text-[#4A5565]"
                      }`}
                      style={{ fontFamily: "Manrope_400Regular" }}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </View>
      {/* MAIN SCROLL CONTENT */}
      {(!user || user.role === "customer") && (
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* SEARCH + SLIDER */}
          <View className="pt-2 px-4">
            <View className="flex flex-row gap-2 justify-between pr-4 mb-4">
              <View
                style={[styles.card, { borderRadius: radius.md }]}
                className="flex flex-row h-[48px] items-center bg-white py-[13px] px-[16px] w-[80%]"
              >
                <Ionicons name="search-outline" size={20} color={colors.text.muted} />
                <TextInput
                  placeholder="Search"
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
                    style={[styles.card]}
                    className="w-[48px] h-[48px] bg-white rounded-full flex justify-center items-center"
                  >
                    <Ionicons
                      name="notifications-outline"
                      size={22}
                      color={colors.text.primary}
                    />
                  </View>
                </Link>
              </View>
            </View>

            {error && (
              <LoadErrorBanner
                onRetry={() => {
                  setError(null);
                  setReloadKey((k) => k + 1);
                }}
              />
            )}
            <PromoBanner />

            {/* FEATURED CATEGORIES */}
            <SectionHeader
              title="Featured Categories"
              action="View All"
              href={"/(drawer)/(tabs)/category"}
            />
            <FlatList
              horizontal
              data={subCategories}
              keyExtractor={(i) => i.id ?? ""}
              renderItem={renderCategoryItem}
              showsHorizontalScrollIndicator={false}
              style={styles.hList}
              ListEmptyComponent={<EmptyList message="No category available" />}
            />
          </View>

          {/* FEATURED LISTINGS */}
          <View className="px-4 mt-4">
            <SectionHeader
              title="Featured Listings"
              action="View All"
              href={"/(drawer)/(tabs)/services"}
            />

            <FlatList
              data={serviceProvicders.slice(0, 6)}
              renderItem={renderListing}
              numColumns={2}
              keyExtractor={(i) => i._id ?? i.id ?? ""}
              scrollEnabled={false}
              columnWrapperStyle={{ justifyContent: "space-between" }}
              ListEmptyComponent={
                <EmptyList message="No service provider available" />
              }
            />
          </View>

          {/* NEW RELEASE */}
          <View className="px-4 mt-4 mb-8">
            <SectionHeader
              title="New Release"
              action="Explore"
              href={"/(drawer)/(tabs)/category"}
            />

            <FlatList
              data={featuredProducts}
              renderItem={renderProduct}
              numColumns={2}
              keyExtractor={(i) => i.id}
              scrollEnabled={false}
              columnWrapperStyle={{ justifyContent: "space-between" }}
            />
          </View>
        </ScrollView>
      )}
      {user && user.role === "businessOwner" && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="bg-[#F9FAFB] flex-1"
        >
          {error && (
            <LoadErrorBanner
              onRetry={() => {
                setError(null);
                setReloadKey((k) => k + 1);
              }}
            />
          )}
          {user && user.role === "businessOwner" && state === "overview" && (
            <View className="px-4 pt-4 flex flex-col gap-[24px] flex-1">
              <PerformanceCard
                stats={[
                  { label: "Revenue", value: naira(stats?.totalRevenue) },
                  { label: "Bookings", value: `${stats?.totalBookings}` },
                  { label: "Rating", value: `${stats?.rating}` },
                ]}
                onPrimaryPress={() => setOpenStats(true)}
                onSecondaryPress={() => setOpenDownload(true)}
              />
              <View className="flex flex-row flex-wrap justify-between">
                {/* Box 1 */}
                <View className="w-[48%] mb-4">
                  <StatCard
                    icon={
                      <Ionicons name="cash-outline" size={24} color="black" />
                    }
                    value={naira(stats?.totalRevenue)}
                    label="Total Revenue"
                  />
                </View>

                {/* Box 2 */}
                <View className="w-[48%] mb-4">
                  <StatCard
                    icon={<Ionicons name="calendar-outline" size={24} color="black" />}
                    value={`${stats?.totalBookings}`}
                    label="Bookings"
                  />
                </View>

                {/* Box 3 */}
                <View className="w-[48%] mb-4">
                  <StatCard
                    icon={
                      <Ionicons
                        name="time-outline"
                        size={24}
                        color="black"
                      />
                    }
                    value={`${stats?.pendingBookings}`}
                    label="Pending"
                  />
                </View>

                {/* Box 4 */}
                <View className="w-[48%] mb-4">
                  <StatCard
                    icon={
                      <Ionicons
                        name="chatbubble-outline"
                        size={24}
                        color="black"
                      />
                    }
                    value="—"
                    label="Messages"
                  />
                </View>
              </View>
              <View className=" flex flex-col gap-2">
                <SectionHeader
                  title="Upcoming Bookings"
                  action="View All"
                  href={"/"}
                />

                <FlatList
                  scrollEnabled={false}
                  numColumns={1}
                  horizontal={false}
                  data={upcoming?.slice(0, 3)}
                  renderItem={({ item }) => (
                    <UpcomingBooking
                      status={item.status}
                      providerId={item.customerId?.fullName ?? "Customer"}
                      appointmentDate={item?.appointmentDate}
                      appointmentTime={item?.appointmentTime}
                      image={item.customerId?.avatarURL}
                      price={item?.servicePrice}
                    />
                  )}
                  keyExtractor={(item) => item.id ?? item._id}
                  ListEmptyComponent={
                    <EmptyList message="You have no upcoming bookings" />
                  }
                />
              </View>
              <View
                className="p-[20px] bg-white rounded-[16px] flex flex-col gap-[16px]"
                style={{
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                  elevation: 5, // Android shadow
                }}
              >
                <Text
                  className="text-[#101828] text-[16px]"
                  style={{ fontFamily: "Manrope_400Regular" }}
                >
                  Quick Actions
                </Text>
                <View className="flex flex-row flex-wrap justify-between">
                  {/* Box 1 */}
                  <View className="w-[48%] mb-4">
                    <QuickActions
                      icon={
                        <Ionicons name="add-circle-outline" size={24} color="#F6339A" />
                      }
                      value="New Listing"
                      route="createListing"
                    />
                  </View>

                  {/* Box 2 */}
                  <View className="w-[48%] mb-4">
                    <QuickActions
                      icon={
                        <Ionicons name="calendar-outline" size={24} color="#F6339A" />
                      }
                      value="Availability"
                      route="availabilityScreen"
                    />
                  </View>

                  {/* Box 3 */}
                  <View className="w-[48%] mb-4">
                    <QuickActions
                      icon={
                        <Ionicons name="cash-outline" size={24} color="#F6339A" />
                      }
                      value="Payments"
                      route="services"
                    />
                  </View>

                  {/* Box 4 */}
                  <View className="w-[48%] mb-4">
                    <QuickActions
                      icon={
                        <Ionicons
                          name="chatbubble-outline"
                          size={24}
                          color="#F6339A"
                        />
                      }
                      value="Messages"
                    />
                  </View>
                </View>
              </View>
            </View>
          )}
          {user && user.role === "businessOwner" && state === "bookings" && (
            <View className="px-4 pt-4 flex flex-col gap-[24px] ">
              <View className="flex flex-row h-[50px] items-center  px-[16px] w-full border-[#E5E7EB] border-[1px] rounded-[14px]">
                <Ionicons name="search-outline" size={24} color="#B2B1B1" />
                <TextInput
                  placeholder="Search bookings..."
                  placeholderTextColor="#B2B1B1"
                  className="flex-1 mx-[8px] text-[16px]"
                />
              </View>
              <View className="flex flex-row gap-[8px]">
                {bookingTabs.map((tab) => {
                  const active = filter === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      onPress={() => setFilter(tab.key as any)}
                      className={`rounded-[10px] h-[36px] px-[12px] flex items-center justify-center  ${
                        active
                          ? "bg-[#F6339A]"
                          : "bg-[#ffffff] border-[#E5E7EB] border-[1px]"
                      }`}
                    >
                      <Text
                        className={`text-[14px] ${
                          active ? "text-[#ffffff]" : "text-[#4A5565]"
                        }`}
                        style={{ fontFamily: "Manrope_400Regular" }}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <FlatList
                scrollEnabled={false}
                numColumns={1}
                horizontal={false}
                data={filteredBookings}
                renderItem={({ item }) => (
                  <Booking
                    fullname={item.customerId.fullName}
                    appointmentDate={item.appointmentDate}
                    appointmentTime={item.appointmentTime}
                    image={item.customerId.avatarURL}
                    description={item.description}
                    price={item.servicePrice}
                    status={item.status}
                    serviceLocation={item.serviceLocation}
                    onViewDetails={() => {
                      handleOpenModal();
                      setBooking(item);
                    }}
                  />
                )}
                keyExtractor={(item) => item.id ?? item._id}
                ListEmptyComponent={
                  <EmptyList message="No bookings found" />
                }
              />
            </View>
          )}
          {user && user.role === "businessOwner" && state === "analytics" && (
            <View className="px-4 pt-4 flex flex-col gap-[24px] ">
              <View className="flex flex-row flex-wrap justify-between">
                {/* Box 1 */}
                <View className="w-[48%] mb-4">
                  <StatCardTwo
                    icon={<Ionicons name="people-outline" size={24} color="#4A5565" />}
                    value={bookingStats?.bookingStats?.totalBookings}
                    label="Total Bookings"
                  />
                </View>

                {/* Box 2 */}
                <View className="w-[48%] mb-4">
                  <StatCardTwo
                    icon={
                      <Ionicons name="checkmark-circle-outline" size={24} color="#4A5565" />
                    }
                    value={bookingStats?.bookingStats?.completedBookings}
                    label="Completed Bookings"
                  />
                </View>

                {/* Box 3 */}
                <View className="w-[48%] mb-4">
                  <StatCardTwo
                    icon={<Ionicons name="people-outline" size={24} color="#4A5565" />}
                    value={bookingStats?.bookingStats?.upcomingBookings}
                    label="Upcoming Bookings"
                  />
                </View>

                {/* Box 4 */}
                <View className="w-[48%] mb-4">
                  <StatCardTwo
                    icon={<Ionicons name="star" size={24} color="#FFC107" />}
                    value={bookingStats?.bookingStats?.completionRate}
                    label="Completion Rate"
                  />
                </View>
              </View>
              <View
                className={`rounded-[16px] p-[20px] bg-white flex flex-col gap-[16px]`}
                style={{
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                  elevation: 5, // Android shadow
                }}
              >
                <Text
                  className="text-[#101828] text-[16px]"
                  style={{ fontFamily: "Manrope_400Regular" }}
                >
                  Top Services
                </Text>

                {bookingStats?.topServices?.length > 0 ? (
                  bookingStats.topServices.map((s: any, idx: number) => (
                    <InfoRow
                      key={idx}
                      title={s.name ?? s.title ?? "Service"}
                      subtitle="Most booked"
                      rightText={s.count ?? s.total ?? 0}
                    />
                  ))
                ) : (
                  <EmptyList message="No service data yet" />
                )}
              </View>
            </View>
          )}
          {user && user.role === "businessOwner" && state === "orders" && (
            <View className="px-4 pt-4 flex flex-col gap-[16px]">
              {/* Order status filter */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex flex-row gap-[8px] pb-1">
                  {ORDER_STATUS_FILTERS.map((f) => {
                    const active = orderFilter === f.key;
                    return (
                      <Pressable
                        key={f.key}
                        onPress={() => setOrderFilter(f.key as any)}
                        className={`rounded-[10px] h-[36px] px-[12px] flex items-center justify-center ${
                          active ? "bg-[#F6339A]" : "bg-white border border-[#E5E7EB]"
                        }`}
                      >
                        <Text
                          className={`text-[13px] ${active ? "text-white" : "text-[#4A5565]"}`}
                          style={{ fontFamily: "Manrope_500Medium" }}
                        >
                          {f.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
              {vendorOrdersLoading ? (
                <View className="py-12 items-center">
                  <ActivityIndicator size="large" color="#FF6EC7" />
                </View>
              ) : (
                <FlatList
                  scrollEnabled={false}
                  data={filteredVendorOrders}
                  keyExtractor={(item) => item.id ?? item._id}
                  ListEmptyComponent={<EmptyList message="No orders found" />}
                  renderItem={({ item }) => {
                    const statusColor = ORDER_STATUS_COLOR[item.status] ?? "#6B7280";
                    const isPending = item.status === "pending";
                    return (
                      <View
                        className="bg-white rounded-[12px] mb-3 overflow-hidden"
                        style={{
                          shadowColor: "#000",
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.08,
                          shadowRadius: 4,
                          elevation: 3,
                        }}
                      >
                        <View className="flex flex-row items-center justify-between px-4 pt-4 pb-2">
                          <View>
                            <Text
                              className="text-[13px] text-[#050404]"
                              style={{ fontFamily: "Manrope_700Bold" }}
                            >
                              {item.orderId}
                            </Text>
                            <Text
                              className="text-[11px] text-[#585757] mt-[2px]"
                              style={{ fontFamily: "Manrope_400Regular" }}
                            >
                              {item.customer?.fullName ?? "Customer"}
                            </Text>
                          </View>
                          <View
                            className="px-3 py-1 rounded-full"
                            style={{ backgroundColor: statusColor + "20" }}
                          >
                            <Text
                              className="text-[11px] capitalize"
                              style={{ color: statusColor, fontFamily: "Manrope_600SemiBold" }}
                            >
                              {statusLabel(item.status)}
                            </Text>
                          </View>
                        </View>
                        <View className="px-4 pb-3">
                          {item.cart?.map((c: any, idx: number) => (
                            <Text
                              key={idx}
                              className="text-[12px] text-[#585757]"
                              style={{ fontFamily: "Manrope_400Regular" }}
                            >
                              {c.product?.title ?? "Product"} × {c.count}
                            </Text>
                          ))}
                        </View>
                        <View className="flex flex-row items-center justify-between px-4 py-3 border-t border-[#F3F3F3]">
                          <Text
                            className="text-[13px] text-[#050404]"
                            style={{ fontFamily: "Manrope_600SemiBold" }}
                          >
                            ₦{vendorOrderTotal(item).toLocaleString()}
                          </Text>
                          {isPending && (
                            <Pressable
                              onPress={() => handleMarkPackaged(item.id ?? item._id)}
                              disabled={packagingId === (item.id ?? item._id)}
                              className="bg-[#8B5CF6] px-3 py-[8px] rounded-[8px] flex flex-row items-center gap-[4px]"
                              style={{ opacity: packagingId === (item.id ?? item._id) ? 0.6 : 1 }}
                            >
                              {packagingId === (item.id ?? item._id) ? (
                                <ActivityIndicator size="small" color="#fff" />
                              ) : null}
                              <Text
                                className="text-white text-[12px]"
                                style={{ fontFamily: "Manrope_600SemiBold" }}
                              >
                                Mark Packaged
                              </Text>
                            </Pressable>
                          )}
                        </View>
                      </View>
                    );
                  }}
                />
              )}
            </View>
          )}
        </ScrollView>
      )}
      <ContactCustomerModal
        visible={open}
        onClose={() => setOpen(false)}
        name={booking?.customerId.fullName || ""}
        service={""}
        phone="+234 802 345 6789"
        appointment={`${formatShortDate(booking?.appointmentDate)} at ${booking?.appointmentTime}`}
        amount={`₦${formatNumberToThousands(booking?.servicePrice || 0)}`}
        onOpenChat={() => {
          setOpen(false);
          router.push("/chat");
        }}
        onCall={() => setOpen(false)}
      />
      <AppModal
        visible={openStats}
        onClose={() => setOpenStats(false)}
        title="Detailed Statistics"
      >
        <DetailedStatsBody
          thisWeek={mappedStats?.thisWeek ?? []}
          thisMonth={mappedStats?.thisMonth ?? []}
          allTime={mappedStats?.allTime ?? []}
        />
      </AppModal>
      <AppModal
        visible={openDownload}
        onClose={() => setOpenDownload(false)}
        title="Download Reports"
      >
        <DownloadReportsBody
          onSelectReport={(key) => {
            console.log("download report", key);
            // call api or navigate to report screen
          }}
          onGenerateCustomReport={({ from, to }) => {
            console.log("custom report", from, to);
            // call api
          }}
        />
      </AppModal>
    </SafeAreaView>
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
