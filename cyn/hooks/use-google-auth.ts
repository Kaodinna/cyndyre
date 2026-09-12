import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { Platform } from "react-native";

WebBrowser.maybeCompleteAuthSession();

const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

// expo-auth-session throws during render if the platform-specific client id
// is missing, which crashes any screen that calls useGoogleAuth(). Track
// whether the id we actually need on this platform is set so callers can
// disable the Google button instead of crashing.
export const isGoogleAuthConfigured = Boolean(
  Platform.select({
    ios: IOS_CLIENT_ID,
    android: ANDROID_CLIENT_ID,
    default: WEB_CLIENT_ID,
  }),
);

export function useGoogleAuth() {
  return Google.useAuthRequest({
    // Fall back to a placeholder so useAuthRequest doesn't throw when Google
    // auth hasn't been configured yet; the button stays disabled via
    // isGoogleAuthConfigured so this placeholder is never actually used.
    iosClientId: IOS_CLIENT_ID || "unconfigured",
    androidClientId: ANDROID_CLIENT_ID || "unconfigured",
    webClientId: WEB_CLIENT_ID || "unconfigured",
    scopes: ["openid", "profile", "email"],
  });
}
