import "server-only";

import { decryptText, tamperDetectedMessage } from "@/lib/crypto";
import type { InspectorField } from "@/lib/report-types";

export function inspectEncryptedField(
  label: string,
  encrypted: string | null,
  associatedData: string,
): InspectorField {
  if (encrypted === null) {
    return {
      label,
      encrypted: null,
      plaintext: null,
      plainBytes: null,
      cipherBytes: null,
      storedBytes: null,
      integrity: "not-applicable",
    };
  }

  try {
    const plaintext = decryptText(encrypted, associatedData);
    const cipherTextHex = encrypted.split(":")[2];
    return {
      label,
      encrypted,
      plaintext,
      plainBytes: Buffer.byteLength(plaintext, "utf8"),
      cipherBytes: Buffer.from(cipherTextHex, "hex").byteLength,
      storedBytes: Buffer.byteLength(encrypted, "utf8"),
      integrity: "verified",
    };
  } catch (error) {
    if (error instanceof Error && error.message === tamperDetectedMessage) {
      return {
        label,
        encrypted,
        plaintext: null,
        plainBytes: null,
        cipherBytes: null,
        storedBytes: Buffer.byteLength(encrypted, "utf8"),
        integrity: "failed",
      };
    }
    throw error;
  }
}
