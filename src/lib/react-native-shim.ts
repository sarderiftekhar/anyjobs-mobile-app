// App code imports "react-native" through this file (see metro.config.js), so
// Text and TextInput render in Satoshi everywhere. Everything else is the
// real react-native. node_modules keep the real module.
export * from "react-native";
export { Text, TextInput } from "./satoshiText";
