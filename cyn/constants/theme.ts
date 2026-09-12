/**
 * Cynderalla design tokens.
 *
 * Single source of truth for color, typography, spacing and radius across the app.
 * The pink scale is reverse-engineered from the app's own existing hex usage
 * (#FF6EC7, #F6339A, #E60076, #C6005C, #861043, #FF9ED9, #FCE7F3, #FFF1F9) rather than
 * inventing a new brand color — `pink[500]` (#FF6EC7) is the canonical brand pink.
 */

export const colors = {
  pink: {
    50: "#FFF1F9",
    100: "#FCE7F3",
    200: "#FBCFE8",
    300: "#FFB3E0",
    400: "#FF9ED9",
    500: "#FF6EC7", // canonical brand pink
    600: "#F6339A",
    700: "#E60076",
    800: "#C6005C",
    900: "#861043",
  },
  text: {
    primary: "#101828",
    secondary: "#4A5565",
    muted: "#667085",
    inverse: "#FFFFFF",
  },
  border: {
    default: "#E5E7EB",
    subtle: "#F2F4F7",
  },
  surface: {
    page: "#FFF8FB", // warm blush-white instead of a cool blue-white
    subtle: "#FCF5F8",
    card: "#FFFFFF",
    tint: "#FFF1F9", // soft pink surface for accent cards/sections
    overlay: "rgba(10, 10, 10, 0.5)",
  },
  status: {
    success: "#10B981",
    successBg: "#D1FAE5",
    error: "#F04438",
    errorBg: "#FEF3F2",
    warning: "#F59E0B",
    warningBg: "#FFFAEB",
    info: "#3B82F6",
    infoBg: "#EFF6FF",
  },
  white: "#FFFFFF",
  black: "#000000",
} as const;

export const spacing = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const typography = {
  pageTitle: { fontSize: 36, lineHeight: 44, fontFamily: "Manrope_700Bold" },
  pageTitleSm: { fontSize: 28, lineHeight: 36, fontFamily: "Manrope_700Bold" },
  sectionTitle: { fontSize: 20, lineHeight: 28, fontFamily: "Manrope_600SemiBold" },
  subsection: { fontSize: 17, lineHeight: 24, fontFamily: "Manrope_600SemiBold" },
  body: { fontSize: 15, lineHeight: 22, fontFamily: "Manrope_400Regular" },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontFamily: "Manrope_500Medium" },
  label: { fontSize: 13, lineHeight: 18, fontFamily: "Manrope_500Medium" },
  caption: { fontSize: 12, lineHeight: 16, fontFamily: "Manrope_400Regular" },
} as const;

// Shadow color is a warm dark plum rather than pure black, so elevation reads
// as a soft warm glow instead of a cool gray shadow.
export const shadow = {
  sm: {
    shadowColor: "#861043",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#861043",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4,
  },
} as const;

// Legacy shape kept only for hooks/use-theme-color.ts (currently unused elsewhere in the app).
export const Colors = {
  light: {
    text: colors.text.primary,
    background: colors.surface.page,
    tint: colors.pink[500],
    icon: colors.text.muted,
    tabIconDefault: colors.text.muted,
    tabIconSelected: colors.pink[500],
  },
  dark: {
    text: colors.text.primary,
    background: colors.surface.page,
    tint: colors.pink[500],
    icon: colors.text.muted,
    tabIconDefault: colors.text.muted,
    tabIconSelected: colors.pink[500],
  },
} as const;

export const Fonts = {
  sans: "Manrope_400Regular",
  sansMedium: "Manrope_500Medium",
  sansSemiBold: "Manrope_600SemiBold",
  sansBold: "Manrope_700Bold",
} as const;
