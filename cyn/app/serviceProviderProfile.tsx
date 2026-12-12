import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  getServiceProvider,
  updateServiceProvider,
} from "@/services/api/request";
import { apiErrorMessage } from "@/helpers/apiError";

const DAYS = [
  ["monday", "Monday"],
  ["tuesday", "Tuesday"],
  ["wednesday", "Wednesday"],
  ["thursday", "Thursday"],
  ["friday", "Friday"],
  ["saturday", "Saturday"],
  ["sunday", "Sunday"],
] as const;

type DayKey = (typeof DAYS)[number][0];

// The editable part of the profile; everything else is shown read-only.
type ProfileDraft = {
  businessName: string;
  businessEmail: string;
  businessPhone: string;
  businessAddress: string;
  businessDescription: string;
};

const to12h = (time?: string) => {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h)) return time;
  const hour = h % 12 || 12;
  const period = h >= 12 ? "PM" : "AM";
  return `${hour}:${String(m || 0).padStart(2, "0")} ${period}`;
};

const hoursFor = (provider: any, day: DayKey) => {
  const d = provider?.businessHours?.[day];
  if (!d || !d.isOpen) return "Closed";
  return `${to12h(d.open)} - ${to12h(d.close)}`;
};

const statusLabel = (status?: string): "Active" | "Pending review" | "Inactive" => {
  if (status === "approved") return "Active";
  if (status === "pending") return "Pending review";
  return "Inactive";
};

const draftFrom = (provider: any): ProfileDraft => ({
  businessName: provider?.businessName ?? "",
  businessEmail: provider?.businessEmail ?? provider?.user?.email ?? "",
  businessPhone: provider?.businessPhone ?? provider?.user?.phoneNumber ?? "",
  businessAddress: provider?.businessAddress ?? "",
  businessDescription: provider?.businessDescription ?? "",
});

export default function MyProfileScreen() {
  const router = useRouter();
  const [provider, setProvider] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(draftFrom(null));

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const data = await getServiceProvider();
      setProvider(data);
      setDraft(draftFrom(data));
    } catch (e) {
      setLoadError(apiErrorMessage(e, "We couldn't load your profile."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saved = draftFrom(provider);
  const shown = isEditing ? draft : saved;

  const startEdit = () => {
    setDraft(draftFrom(provider));
    setIsEditing(true);
  };
  const cancelEdit = () => {
    setDraft(draftFrom(provider));
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!draft.businessName.trim()) {
      Alert.alert("Missing info", "Business name is required.");
      return;
    }
    try {
      setSaving(true);
      const providerId = provider?.id ?? provider?._id;
      const updated = await updateServiceProvider(providerId, {
        businessName: draft.businessName.trim(),
        businessEmail: draft.businessEmail.trim() || undefined,
        businessPhone: draft.businessPhone.trim() || undefined,
        businessAddress: draft.businessAddress.trim(),
        businessDescription: draft.businessDescription.trim(),
      });
      setProvider((prev: any) => ({ ...prev, ...(updated ?? draft) }));
      setIsEditing(false);
    } catch (e) {
      Alert.alert("Save failed", apiErrorMessage(e, "Please try again."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#FFFFFF] items-center justify-center">
        <ActivityIndicator size="large" color="#F6339A" />
      </SafeAreaView>
    );
  }

  if (loadError || !provider) {
    return (
      <SafeAreaView className="flex-1 bg-[#FFFFFF] items-center justify-center px-8 gap-[12px]">
        <Ionicons name="alert-circle-outline" size={36} color="#F6339A" />
        <Text
          className="text-[14px] text-[#4A5565] text-center"
          style={{ fontFamily: "Manrope_500Medium" }}
        >
          {loadError ?? "We couldn't load your profile."}
        </Text>
        <Pressable
          onPress={load}
          className="h-[40px] px-[20px] rounded-[10px] bg-[#F6339A] items-center justify-center"
        >
          <Text className="text-white text-[14px]" style={{ fontFamily: "Manrope_600SemiBold" }}>
            Try again
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const coverImage: string | undefined = provider.images?.[0];

  return (
    <SafeAreaView className="flex-1 bg-[#FFFFFF]">
      {/* Top bar */}
      <View className="px-4 pt-4 pb-3 flex flex-row items-center justify-between border-b border-[#EAECF0]">
        <View className="flex flex-row items-center gap-[10px]">
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={22} color="#101828" />
          </Pressable>
          <Text
            className="text-[16px] text-[#101828]"
            style={{ fontFamily: "Manrope_700Bold" }}
          >
            My Profile
          </Text>
        </View>

        {!isEditing ? (
          <Pressable
            onPress={startEdit}
            className="h-[32px] px-[12px] rounded-[10px] bg-[#F6339A] flex flex-row items-center gap-[6px] justify-center"
          >
            <Ionicons name="pencil" size={14} color="#FFFFFF" />
            <Text
              className="text-[12px] text-[#FFFFFF]"
              style={{ fontFamily: "Manrope_600SemiBold" }}
            >
              Edit
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleSave}
            disabled={saving}
            className={`h-[32px] px-[12px] rounded-[10px] flex flex-row items-center gap-[6px] justify-center ${
              saving ? "bg-[#FAD1E8]" : "bg-[#F6339A]"
            }`}
          >
            <Ionicons name="save-outline" size={14} color="#FFFFFF" />
            <Text
              className="text-[12px] text-[#FFFFFF]"
              style={{ fontFamily: "Manrope_600SemiBold" }}
            >
              {saving ? "Saving..." : "Save"}
            </Text>
          </Pressable>
        )}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <View className="px-4 py-4 gap-[12px]">
            {/* Cover + basic info card */}
            <View className="border border-[#EAECF0] rounded-[14px] overflow-hidden bg-[#FFFFFF]">
              {coverImage ? (
                <Image
                  source={{ uri: coverImage }}
                  style={{ width: "100%", height: 150 }}
                  resizeMode="cover"
                />
              ) : (
                <View
                  style={{ width: "100%", height: 150 }}
                  className="bg-[#FCE7F3] items-center justify-center"
                >
                  <Ionicons name="storefront-outline" size={36} color="#F6339A" />
                </View>
              )}

              <View className="p-[12px] gap-[10px]">
                {isEditing ? (
                  <InputField
                    value={draft.businessName}
                    onChangeText={(v) =>
                      setDraft((p) => ({ ...p, businessName: v }))
                    }
                    placeholder="Business name"
                  />
                ) : (
                  <Text
                    className="text-[16px] text-[#101828]"
                    style={{ fontFamily: "Manrope_700Bold" }}
                  >
                    {saved.businessName}
                  </Text>
                )}

                <View className="flex flex-row items-center justify-between">
                  <View className="gap-[6px] flex-1 pr-2">
                    <Text
                      className="text-[13px] text-[#667085]"
                      style={{ fontFamily: "Manrope_400Regular" }}
                    >
                      {provider.user?.fullName}
                    </Text>
                    {!!(provider.city || provider.state) && (
                      <View className="flex flex-row items-center gap-[6px]">
                        <Ionicons name="location-outline" size={14} color="#667085" />
                        <Text
                          className="text-[13px] text-[#667085]"
                          style={{ fontFamily: "Manrope_400Regular" }}
                        >
                          {[provider.city, provider.state].filter(Boolean).join(", ")}
                        </Text>
                      </View>
                    )}
                  </View>

                  <StatusPill status={statusLabel(provider.status)} />
                </View>
              </View>
            </View>

            {/* Contact Information */}
            <Card title="Contact Information">
              <InfoRow
                icon="mail-outline"
                label="Business email"
                isEditing={isEditing}
                value={shown.businessEmail}
                onChange={(v) => setDraft((p) => ({ ...p, businessEmail: v }))}
              />
              <Divider />
              <InfoRow
                icon="call-outline"
                label="Business phone"
                isEditing={isEditing}
                value={shown.businessPhone}
                onChange={(v) => setDraft((p) => ({ ...p, businessPhone: v }))}
              />
              <Divider />
              <InfoRow
                icon="location-outline"
                label="Address"
                isEditing={isEditing}
                value={shown.businessAddress}
                onChange={(v) => setDraft((p) => ({ ...p, businessAddress: v }))}
              />
            </Card>

            {/* About */}
            <Card title="About">
              {isEditing ? (
                <TextInput
                  value={draft.businessDescription}
                  onChangeText={(v) =>
                    setDraft((p) => ({ ...p, businessDescription: v }))
                  }
                  placeholder="Write something about your business..."
                  placeholderTextColor="#98A2B3"
                  multiline
                  textAlignVertical="top"
                  className="min-h-[90px] rounded-[12px] border border-[#EAECF0] bg-[#FFFFFF] px-[12px] py-[10px] text-[13px] text-[#101828]"
                  style={{ fontFamily: "Manrope_400Regular" }}
                />
              ) : (
                <Text
                  className="text-[13px] text-[#667085]"
                  style={{ fontFamily: "Manrope_400Regular", lineHeight: 19 }}
                >
                  {saved.businessDescription || "Tell customers what you do best — tap Edit to add a description."}
                </Text>
              )}
            </Card>

            {/* Operating Hours (read-only; bookable times live in Availability) */}
            <Card title="Operating Hours">
              {DAYS.map(([key, label]) => (
                <HoursRow
                  key={key}
                  day={label}
                  isEditing={false}
                  value={hoursFor(provider, key)}
                  onChange={() => {}}
                />
              ))}
              <Pressable
                onPress={() => router.push("/availabilityScreen")}
                className="flex flex-row items-center gap-[6px] pt-[4px]"
              >
                <Ionicons name="calendar-outline" size={14} color="#F6339A" />
                <Text
                  className="text-[13px] text-[#F6339A]"
                  style={{ fontFamily: "Manrope_600SemiBold" }}
                >
                  Manage bookable hours in Availability
                </Text>
              </Pressable>
            </Card>

            {isEditing ? (
              <Pressable
                onPress={cancelEdit}
                className="h-[44px] rounded-[12px] border border-[#D0D5DD] bg-[#FFFFFF] items-center justify-center"
              >
                <Text
                  className="text-[13px] text-[#344054]"
                  style={{ fontFamily: "Manrope_400Regular" }}
                >
                  Cancel Editing
                </Text>
              </Pressable>
            ) : null}

            <View className="h-[24px]" />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ---------- UI helpers ---------- */

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View className="border border-[#EAECF0] rounded-[14px] bg-[#FFFFFF] p-[12px] gap-[10px]">
      <Text
        className="text-[12px] text-[#101828]"
        style={{ fontFamily: "Manrope_700Bold" }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function Divider() {
  return <View className="h-[1px] bg-[#EAECF0]" />;
}

function StatusPill({
  status,
}: {
  status: "Active" | "Pending review" | "Inactive";
}) {
  const active = status === "Active";
  const pending = status === "Pending review";
  return (
    <View
      className={`h-[22px] px-[10px] rounded-full items-center justify-center ${
        active ? "bg-[#ECFDF3]" : pending ? "bg-[#FFFAEB]" : "bg-[#FEE4E2]"
      }`}
    >
      <Text
        className={`text-[11px] ${active ? "text-[#12B76A]" : pending ? "text-[#B54708]" : "text-[#F04438]"}`}
        style={{ fontFamily: "Manrope_600SemiBold" }}
      >
        {status}
      </Text>
    </View>
  );
}

function InputField({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#98A2B3"
      className="h-[44px] rounded-[12px] border border-[#EAECF0] bg-[#FFFFFF] px-[12px] text-[14px] text-[#101828]"
      style={{ fontFamily: "Manrope_400Regular" }}
    />
  );
}

function InfoRow({
  icon,
  label,
  value,
  isEditing,
  onChange,
}: {
  icon: any;
  label: string;
  value: string;
  isEditing: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <View className="flex flex-row items-center gap-[10px]">
      <Ionicons name={icon} size={16} color="#667085" />
      <View className="flex-1">
        <Text
          className="text-[12px] text-[#667085]"
          style={{ fontFamily: "Manrope_400Regular" }}
        >
          {label}
        </Text>

        {isEditing ? (
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder={label}
            placeholderTextColor="#98A2B3"
            className="h-[40px] rounded-[12px] border border-[#EAECF0] bg-[#FFFFFF] px-[10px] text-[13px] text-[#101828] mt-[6px]"
            style={{ fontFamily: "Manrope_400Regular" }}
          />
        ) : (
          <Text
            className="text-[13px] text-[#101828] mt-[2px]"
            style={{ fontFamily: "Manrope_400Regular" }}
          >
            {value || "Not set"}
          </Text>
        )}
      </View>
    </View>
  );
}

function HoursRow({
  day,
  value,
  isEditing,
  onChange,
}: {
  day: string;
  value: string;
  isEditing: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <View className="flex flex-row items-center justify-between">
      <Text
        className="text-[12px] text-[#667085]"
        style={{ fontFamily: "Manrope_400Regular" }}
      >
        {day}
      </Text>

      {isEditing ? (
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder="e.g 9:00 AM - 6:00 PM"
          placeholderTextColor="#98A2B3"
          className="h-[34px] w-[150px] rounded-[10px] border border-[#EAECF0] bg-[#FFFFFF] px-[10px] text-[12px] text-[#101828] text-right"
          style={{ fontFamily: "Manrope_400Regular" }}
        />
      ) : (
        <Text
          className="text-[12px] text-[#101828]"
          style={{ fontFamily: "Manrope_600SemiBold" }}
        >
          {value || "Not set"}
        </Text>
      )}
    </View>
  );
}
