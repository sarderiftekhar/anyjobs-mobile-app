import { Platform, type TextStyle, type ViewStyle } from "react-native";
import { colors } from "../../theme/colors";

// Removes the browser's own square focus outline in the web preview; the pill
// around the input shows focus instead.
export const noWebOutline: TextStyle =
  Platform.OS === "web"
    ? ({ outlineStyle: "none", outlineWidth: 0, outlineColor: "transparent" } as unknown as TextStyle)
    : {};

// Focused pill: brand-blue border plus a soft blue glow ring around it.
export const focusedPill: ViewStyle = {
  borderColor: colors.primary.DEFAULT,
  ...Platform.select<ViewStyle>({
    web: { boxShadow: "0 0 0 4px rgba(0,100,236,0.18), 0 6px 18px rgba(0,100,236,0.18)" } as ViewStyle,
    default: {
      shadowColor: colors.primary.DEFAULT,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 6,
    },
  }),
};
