import { useReducedMotion } from "react-native-reanimated";

/**
 * Screen transitions shared by the candidate, employer and admin apps, so the
 * whole app moves the same way.
 *
 * Note: the web preview doesn't run native stack transitions (screens just
 * swap there); tab shifts and the tab pop-up menus do animate on web.
 */

/**
 * Screens opened on top of another (job details, settings, chat…): the page
 * slides in sideways on both platforms (like the reference video), and on
 * iOS a back-swipe works from anywhere on the screen, not only the left edge.
 */
export const STACK_TRANSITION = {
  animation: "slide_from_right",
  fullScreenGestureEnabled: true,
} as const;

/** Full-height sheets (apply, create job…): rise from the bottom as a modal. */
export const MODAL_TRANSITION = {
  animation: "slide_from_bottom",
  presentation: "modal",
} as const;

/**
 * Switching bottom tabs: the new tab slides in slightly from its side while
 * fading in. Off when the user has turned on the system "Reduce motion".
 */
export function useTabTransition() {
  const reduceMotion = useReducedMotion();
  return { animation: reduceMotion ? "none" : "shift" } as const;
}

/**
 * Between the logged-out screens and the app (login / logout): a short fade.
 * Swipe-back is off so nobody can swipe from the app back to the login screen.
 */
export function useRootTransition() {
  const reduceMotion = useReducedMotion();
  return {
    headerShown: false,
    animation: reduceMotion ? "none" : "fade",
    gestureEnabled: false,
  } as const;
}
