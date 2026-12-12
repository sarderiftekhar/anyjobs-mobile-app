import {
  Text,
  ActivityIndicator,
  View,
  type TouchableOpacityProps,
} from "react-native";
import { PressableScale } from "../animation/PressableScale";
import { MorphPill } from "./MorphPill";
import { StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../../theme/colors";
import { shadows } from "../../theme/shadows";
import { splitLayoutClasses } from "../../lib/layoutClasses";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

type ButtonRadius = "full" | "xl" | "lg";

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  /** Corner radius. "full" (default) is a pill; "xl"/"lg" are rounded rectangles. */
  radius?: ButtonRadius;
  /** Enter as a circle that stretches into the full pill (key CTAs only). */
  morph?: boolean;
}

const radiusStyles: Record<ButtonRadius, string> = {
  full: "rounded-full",
  xl: "rounded-xl",
  lg: "rounded-lg",
};

const variantStyles: Record<ButtonVariant, string> = {
  primary: "overflow-hidden",
  secondary: "bg-primary-light",
  outline: "bg-transparent border border-primary/30",
  ghost: "bg-transparent",
  danger: "bg-danger",
};

const variantTextStyles: Record<ButtonVariant, string> = {
  primary: "text-white",
  secondary: "text-primary",
  outline: "text-primary",
  ghost: "text-primary",
  danger: "text-white",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "py-2.5 px-4 min-h-[36px]",
  md: "py-3 px-5 min-h-[44px]",
  lg: "py-4 px-6 min-h-[52px]",
};

const sizeTextStyles: Record<ButtonSize, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-base",
};

const MORPH_HEIGHT: Record<ButtonSize, number> = { sm: 36, md: 44, lg: 52 };
const MORPH_COLOR: Record<ButtonVariant, string> = {
  primary: colors.primary.DEFAULT,
  secondary: colors.primary.light,
  outline: "transparent",
  ghost: "transparent",
  danger: colors.danger,
};

export function Button({
  title,
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  disabled,
  className,
  style,
  radius = "full",
  morph = false,
  activeOpacity = 0.85,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const showBrandShadow = variant === "primary" && !isDisabled;
  // Layout classes (flex-1, margins, width, self-*) size the outer pressable
  // in its parent; the rest style the inner surface.
  const { outer, inner } = splitLayoutClasses(className);

  const surfaceEl = (
      <View
        className={`flex-row items-center justify-center ${radiusStyles[radius]} ${variantStyles[variant]} ${sizeStyles[size]} ${isDisabled ? "opacity-50" : ""} ${inner}`}
      >
        {variant === "primary" && (
          // Solid brand fill (gradients.cta is one flat colour).
          <LinearGradient
            pointerEvents="none"
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
        )}
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variant === "primary" || variant === "danger" ? "#fff" : colors.primary.DEFAULT}
          />
        ) : (
          <>
            {icon && <View className="mr-2">{icon}</View>}
            <Text
              numberOfLines={2}
              className={`shrink text-center font-semibold ${variantTextStyles[variant]} ${sizeTextStyles[size]}`}
            >
              {title}
            </Text>
          </>
        )}
      </View>
  );

  // Two layers: `style`, layout classes and the brand shadow sit on the
  // outer, scaling pressable; the remaining classes style the inner surface.
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      activeOpacity={activeOpacity}
      {...(props as Omit<TouchableOpacityProps, "style">)}
      disabled={isDisabled}
      className={outer || undefined}
      style={[showBrandShadow && shadows.brand, style]}
    >
      {morph ? (
        <MorphPill height={MORPH_HEIGHT[size]} color={MORPH_COLOR[variant]} fill>
          {surfaceEl}
        </MorphPill>
      ) : (
        surfaceEl
      )}
    </PressableScale>
  );
}
