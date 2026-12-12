// Web: babel-preset-expo rewrites `import { Text } from "react-native"` to
// react-native-web/dist/exports/Text, so metro.config.js sends that path here.
import { Text } from "../satoshiText";
export default Text;
