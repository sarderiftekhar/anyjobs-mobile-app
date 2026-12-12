import { Redirect } from "expo-router";

/** Interviews now live in My Jobs; this keeps old links working. */
export default function InterviewsRedirect() {
  return <Redirect href="/(candidate)/(tabs)/my-jobs?view=interviews" />;
}
