import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import {
  decryptText,
  encryptText,
  tamperDetectedMessage,
} from "./crypto-core";

const originalKey = process.env.ENCRYPTION_MASTER_KEY;
const testContext = "ethiguard:test:report:title";

test("AES-256-GCM returns the expected format and round-trips UTF-8", () => {
  process.env.ENCRYPTION_MASTER_KEY = randomBytes(32).toString("hex");
  const plaintext = "Laporan dengan karakter UTF-8: etika profesi.";

  const result = encryptText(plaintext, testContext);
  const [iv, authTag, ciphertext] = result.encrypted.split(":");

  assert.match(iv, /^[\da-f]{24}$/);
  assert.match(authTag, /^[\da-f]{32}$/);
  assert.equal(result.plainBytes, Buffer.byteLength(plaintext, "utf8"));
  assert.equal(result.cipherBytes, Buffer.from(ciphertext, "hex").byteLength);
  assert.equal(decryptText(result.encrypted, testContext), plaintext);
});

test("AES-256-GCM uses a fresh IV for each encryption", () => {
  process.env.ENCRYPTION_MASTER_KEY = randomBytes(32).toString("hex");

  const firstIv = encryptText("laporan sama", testContext).encrypted.split(":")[0];
  const secondIv = encryptText("laporan sama", testContext).encrypted.split(":")[0];

  assert.notEqual(firstIv, secondIv);
});

test("AES-256-GCM rejects a modified ciphertext and malformed payload", () => {
  process.env.ENCRYPTION_MASTER_KEY = randomBytes(32).toString("hex");
  const encrypted = encryptText("data sensitif", testContext).encrypted;
  const parts = encrypted.split(":");
  const changedLastDigit = parts[2].endsWith("0") ? "1" : "0";
  parts[2] = `${parts[2].slice(0, -1)}${changedLastDigit}`;

  assert.throws(
    () => decryptText(parts.join(":"), testContext),
    (error: unknown) =>
      error instanceof Error && error.message === tamperDetectedMessage,
  );
  assert.throws(
    () => decryptText("broken:payload", testContext),
    (error: unknown) =>
      error instanceof Error && error.message === tamperDetectedMessage,
  );
  assert.throws(
    () => decryptText("", testContext),
    (error: unknown) =>
      error instanceof Error && error.message === tamperDetectedMessage,
  );
});

test("AES-256-GCM rejects decryption with a different valid key", () => {
  process.env.ENCRYPTION_MASTER_KEY = randomBytes(32).toString("hex");
  const encrypted = encryptText("catatan rahasia", testContext).encrypted;
  process.env.ENCRYPTION_MASTER_KEY = randomBytes(32).toString("hex");

  assert.throws(
    () => decryptText(encrypted, testContext),
    (error: unknown) =>
      error instanceof Error && error.message === tamperDetectedMessage,
  );
});

test("AES-256-GCM rejects ciphertext associated with another report field", () => {
  process.env.ENCRYPTION_MASTER_KEY = randomBytes(32).toString("hex");
  const encrypted = encryptText("judul rahasia", "report-1:title").encrypted;

  assert.throws(
    () => decryptText(encrypted, "report-1:description"),
    (error: unknown) =>
      error instanceof Error && error.message === tamperDetectedMessage,
  );
});

test("AES-256-GCM reports invalid key configuration explicitly", () => {
  process.env.ENCRYPTION_MASTER_KEY = "invalid";

  assert.throws(
    () => encryptText("laporan", testContext),
    /ENCRYPTION_MASTER_KEY harus berisi tepat 64/,
  );
});

test.after(() => {
  if (originalKey === undefined) {
    delete process.env.ENCRYPTION_MASTER_KEY;
  } else {
    process.env.ENCRYPTION_MASTER_KEY = originalKey;
  }
});
