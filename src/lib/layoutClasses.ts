/**
 * Split a NativeWind className into the classes that size/position a
 * component in its parent ("outer": flex, margins, width, self-alignment,
 * absolute offsets) and everything else ("inner": colours, padding, borders,
 * radius, text).
 *
 * Primitives such as Button and Card render a wrapper (for press scaling or
 * entrance animation) around the styled surface. Layout classes must land on
 * that wrapper, otherwise `className="flex-1"` on a Button in a row does
 * nothing and the buttons keep their label width and run off the screen.
 */
const OUTER_CLASS =
  /^-?(flex-(1|auto|none|initial)|grow(-0)?|shrink(-0)?|basis-.+|self-.+|w-.+|min-w-.+|max-w-.+|m[trblxy]?-.+|absolute|relative|(top|bottom|left|right|inset(-[xy])?)-.+|z-.+|order-.+)$/;

export function splitLayoutClasses(className?: string): { outer: string; inner: string } {
  if (!className) return { outer: "", inner: "" };
  const outer: string[] = [];
  const inner: string[] = [];
  for (const token of className.split(/\s+/)) {
    if (!token) continue;
    (OUTER_CLASS.test(token) ? outer : inner).push(token);
  }
  return { outer: outer.join(" "), inner: inner.join(" ") };
}
