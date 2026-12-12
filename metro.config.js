const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
const finalConfig = withNativeWind(config, { input: "./global.css" });

// App-wide Satoshi: app code that imports "react-native" gets a shim whose
// Text/TextInput pick the right static Satoshi weight (src/lib/satoshiText.tsx).
// The shim files themselves and node_modules still get the real module.
const SHIM = path.resolve(__dirname, "src/lib/react-native-shim.ts");
const SATOSHI = path.resolve(__dirname, "src/lib/satoshiText.tsx");
const WEB_TEXT = path.resolve(__dirname, "src/lib/satoshiWeb/Text.ts");
const WEB_TEXT_INPUT = path.resolve(__dirname, "src/lib/satoshiWeb/TextInput.ts");
const WEB_EXPORT = /^react-native-web\/dist\/(?:cjs\/)?exports\/(Text|TextInput)(?:\/index(?:\.js)?)?$/;
const previousResolve = finalConfig.resolver.resolveRequest;

finalConfig.resolver.resolveRequest = (context, moduleName, platform) => {
  const origin = context.originModulePath;
  const fromApp =
    !origin.includes(`${path.sep}node_modules${path.sep}`) && !origin.includes("/node_modules/");
  // Web: babel rewrites react-native imports to react-native-web exports.
  const web = fromApp && origin !== SATOSHI && WEB_EXPORT.exec(moduleName);
  if (web) {
    return { type: "sourceFile", filePath: web[1] === "Text" ? WEB_TEXT : WEB_TEXT_INPUT };
  }
  if (
    moduleName === "react-native" &&
    !origin.includes(`${path.sep}node_modules${path.sep}`) &&
    !origin.includes("/node_modules/") &&
    origin !== SHIM &&
    origin !== SATOSHI
  ) {
    return { type: "sourceFile", filePath: SHIM };
  }
  return previousResolve
    ? previousResolve(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = finalConfig;
