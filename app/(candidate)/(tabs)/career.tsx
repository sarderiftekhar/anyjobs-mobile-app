import { Redirect } from "expo-router";

/**
 * The Career tab's button opens a pop-up menu (see _layout.tsx) and never
 * navigates here. This route exists only because every tab needs one; if it is
 * reached directly (e.g. by URL), send the user to Interviews.
 */
export default function CareerTab() {
  return <Redirect href="/(candidate)/interviews" />;
}
