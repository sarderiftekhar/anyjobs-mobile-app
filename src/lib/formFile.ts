import { Platform } from "react-native";

export interface PickedFile {
  uri: string;
  name: string;
  type: string;
}

/**
 * Add a picked file (document or image picker asset) to a FormData body.
 *
 * iOS/Android: React Native's FormData takes a `{ uri, name, type }` object.
 * Web: a browser FormData would stringify that object to "[object Object]"
 * and the API rejects it ("The cv field must be a file"), so read the
 * picker's blob/data URI into a real Blob first.
 */
export async function appendFile(form: FormData, field: string, file: PickedFile): Promise<void> {
  if (Platform.OS === "web") {
    const blob = await (await fetch(file.uri)).blob();
    form.append(field, new File([blob], file.name, { type: file.type || blob.type }));
    return;
  }
  form.append(field, { uri: file.uri, name: file.name, type: file.type } as any);
}
