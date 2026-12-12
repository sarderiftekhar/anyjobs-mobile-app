import { createContext, forwardRef, useContext } from "react";
import {
  Text as RNText,
  TextInput as RNTextInput,
  StyleSheet,
  type TextProps,
  type TextInputProps,
  type StyleProp,
  type TextStyle,
} from "react-native";
import { Platform } from "react-native";
import { Asset } from "expo-asset";
import { cssInterop } from "nativewind";

/**
 * App-wide Satoshi. metro.config.js points every `import ... from
 * "react-native"` in app code at src/lib/react-native-shim.ts, which swaps in
 * these Text / TextInput wrappers. Each picks the static Satoshi file for its
 * font weight (static files, because Android ignores the weight axis of a
 * variable font). Text that sets its own non-Satoshi fontFamily (icon fonts,
 * monospace) is left alone. Nested text inherits its parent's weight.
 */

const FAMILY: Record<string, string> = {
  "100": "Satoshi-Light",
  "200": "Satoshi-Light",
  "300": "Satoshi-Light",
  "400": "Satoshi-Regular",
  normal: "Satoshi-Regular",
  "500": "Satoshi-Medium",
  "600": "Satoshi-SemiBold",
  "700": "Satoshi-Bold",
  bold: "Satoshi-Bold",
  "800": "Satoshi-ExtraBold",
  "900": "Satoshi-Black",
};

// Web: NativeWind applies classes like `font-bold` as real CSS, so the
// wrapper can't see the weight. Register every static file under one
// "Satoshi" family with its weight and let the browser pick the face.
const IS_WEB = Platform.OS === "web";
if (IS_WEB && typeof document !== "undefined" && !document.getElementById("satoshi-faces")) {
  const faces: [number, number][] = [
    [300, require("../../assets/fonts/Satoshi-Light.ttf")],
    [400, require("../../assets/fonts/Satoshi-Regular.ttf")],
    [500, require("../../assets/fonts/Satoshi-Medium.ttf")],
    [600, require("../../assets/fonts/Satoshi-SemiBold.ttf")],
    [700, require("../../assets/fonts/Satoshi-Bold.ttf")],
    [800, require("../../assets/fonts/Satoshi-ExtraBold.ttf")],
    [900, require("../../assets/fonts/Satoshi-Black.ttf")],
  ];
  const tag = document.createElement("style");
  tag.id = "satoshi-faces";
  tag.textContent = faces
    .map(
      ([weight, mod]) =>
        `@font-face{font-family:"Satoshi";src:url("${Asset.fromModule(mod).uri}") format("truetype");font-weight:${weight};font-style:normal;font-display:swap;}`
    )
    .join("");
  document.head.appendChild(tag);
}

// The weight in effect for the surrounding text, so a nested <Text> without
// its own weight keeps its parent's (e.g. a coloured word inside a heading).
const ParentWeight = createContext<string | null>(null);

function resolve(style: StyleProp<TextStyle>, parentWeight: string | null) {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  if (flat.fontFamily && !flat.fontFamily.startsWith("Satoshi")) {
    return { style, weight: parentWeight };
  }
  if (IS_WEB) {
    // Weight stays with CSS / style; the browser picks the matching face.
    return { style: [style, { fontFamily: "Satoshi" }], weight: parentWeight };
  }
  const weight = flat.fontWeight != null ? String(flat.fontWeight) : parentWeight ?? "400";
  return {
    style: [style, { fontFamily: FAMILY[weight] ?? "Satoshi-Regular", fontWeight: "normal" as const }],
    weight,
  };
}

const SatoshiText = forwardRef<RNText, TextProps>(function SatoshiText({ style, children, ...props }, ref) {
  const parentWeight = useContext(ParentWeight);
  const r = resolve(style, parentWeight);
  return (
    <RNText ref={ref} style={r.style} {...props}>
      <ParentWeight.Provider value={r.weight}>{children}</ParentWeight.Provider>
    </RNText>
  );
});

const SatoshiTextInput = forwardRef<RNTextInput, TextInputProps>(function SatoshiTextInput(
  { style, ...props },
  ref
) {
  return <RNTextInput ref={ref} style={resolve(style, null).style} {...props} />;
});

// Let NativeWind turn className into `style` before the wrapper reads it.
cssInterop(SatoshiText, { className: "style" });
cssInterop(SatoshiTextInput, {
  className: { target: "style", nativeStyleToProp: { textAlign: true } },
  placeholderClassName: { target: false, nativeStyleToProp: { color: "placeholderTextColor" } },
});

// Keep static members (e.g. TextInput.State) available.
Object.assign(SatoshiTextInput, RNTextInput);

export const Text = SatoshiText as unknown as typeof RNText;
export const TextInput = SatoshiTextInput as unknown as typeof RNTextInput;
