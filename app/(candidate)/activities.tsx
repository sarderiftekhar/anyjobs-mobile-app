import { Redirect } from "expo-router";

/** Activity now lives in My Jobs; this keeps old links working. */
export default function ActivitiesRedirect() {
  return <Redirect href="/(candidate)/(tabs)/my-jobs?view=activity" />;
}
