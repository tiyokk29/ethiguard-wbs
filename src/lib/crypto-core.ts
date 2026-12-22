import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { performance } from "node:perf_hooks";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const TAMPER_ERROR =
  "TAMPER_DETECTED: Integritas ciphertext rusak atau kunci tidak valid";

function getMasterKey(): Buffer {
  const value = process.env.ENCRYPTION_MASTER_KEY;
  if (!value || !/^[\da-fA-F]{64}$/.test(value)) {
    throw new Error(
      "ENCRYPTION_MASTER_KEY harus berisi tepat 64 karakter heksadesimal (32 byte).",
    );
  }

  return Buffer.from(value, "hex");
}

export function encryptText(plainText: string, associatedData: string): {
  encrypted: string;
  durationMs: number;
  plainBytes: number;
  cipherBytes: number;
} {
  if (typeof plainText !== "string") {
    throw new TypeError("Teks yang akan dienkripsi harus berupa string.");
  }

  const plainBuffer = Buffer.from(plainText, "utf8");
  const iv = randomBytes(IV_LENGTH);
  const startedAt = performance.now();
  const cipher = createCipheriv(ALGORITHM, getMasterKey(), iv);
  cipher.setAAD(Buffer.from(associatedData, "utf8"));
  const cipherBuffer = Buffer.concat([
    cipher.update(plainBuffer),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  const durationMs = performance.now() - startedAt;

  return {
    encrypted: `${iv.toString("hex")}:${authTag.toString("hex")}:${cipherBuffer.toString("hex")}`,
    durationMs,
    plainBytes: plainBuffer.byteLength,
    cipherBytes: cipherBuffer.byteLength,
  };
}

export function decryptText(payload: string, associatedData: string): string {
  const parts = payload.split(":");
  if (
    parts.length !== 3 ||
    !/^[\da-fA-F]{24}$/.test(parts[0]) ||
    !/^[\da-fA-F]{32}$/.test(parts[1]) ||
    !/^(?:[\da-fA-F]{2})*$/.test(parts[2])
  ) {
    throw new Error(TAMPER_ERROR);
  }

  const [ivHex, authTagHex, cipherTextHex] = parts;

  try {
    const decipher = createDecipheriv(
      ALGORITHM,
      getMasterKey(),
      Buffer.from(ivHex, "hex"),
    );
    decipher.setAAD(Buffer.from(associatedData, "utf8"));
    decipher.setAuthTag(Buffer.from(authTagHex, "hex"));

    return Buffer.concat([
      decipher.update(Buffer.from(cipherTextHex, "hex")),
      decipher.final(),
    ]).toString("utf8");
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith("ENCRYPTION_MASTER_KEY")
    ) {
      throw error;
    }
    throw new Error(TAMPER_ERROR);
  }
}

export const tamperDetectedMessage = TAMPER_ERROR;
