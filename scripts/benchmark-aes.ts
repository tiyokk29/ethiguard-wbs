import "dotenv/config";

import { performance } from "node:perf_hooks";
import {
  decryptText,
  encryptText,
  tamperDetectedMessage,
} from "../src/lib/crypto-core";

const ITERATIONS = 10;
const WORD_COUNTS = [100, 500, 1_000, 2_500] as const;

function makeReportText(wordCount: number): string {
  const words = Array.from({ length: wordCount }, (_, index) =>
    `laporan${String(index % 97).padStart(2, "0")}`,
  );
  return words.join(" ");
}

async function main() {
  if (!process.env.ENCRYPTION_MASTER_KEY) {
    throw new Error(
      "ENCRYPTION_MASTER_KEY belum diatur. Salin .env.example menjadi .env dan buat kunci 32-byte.",
    );
  }

  const rows: Array<{
    words: number;
    plainBytes: number;
    cipherBytes: number;
    encryptMs: number;
    decryptMs: number;
  }> = [];

  for (const wordCount of WORD_COUNTS) {
    const plaintext = makeReportText(wordCount);
    let encryptionTotal = 0;
    let decryptionTotal = 0;
    let plainBytes = 0;
    let cipherBytes = 0;
    const associatedData = `ethiguard:benchmark:v1:${wordCount}`;

    for (let iteration = 0; iteration < ITERATIONS; iteration += 1) {
      const encrypted = encryptText(plaintext, associatedData);
      encryptionTotal += encrypted.durationMs;
      plainBytes = encrypted.plainBytes;
      cipherBytes = encrypted.cipherBytes;

      const decryptStartedAt = performance.now();
      const decrypted = decryptText(encrypted.encrypted, associatedData);
      decryptionTotal += performance.now() - decryptStartedAt;
      if (decrypted !== plaintext) {
        throw new Error(`Hasil dekripsi tidak sama untuk skenario ${wordCount} kata.`);
      }
    }

    rows.push({
      words: wordCount,
      plainBytes,
      cipherBytes,
      encryptMs: encryptionTotal / ITERATIONS,
      decryptMs: decryptionTotal / ITERATIONS,
    });
  }

  const tableRows = rows.map((row) => [
    row.words.toLocaleString("id-ID"),
    row.plainBytes.toLocaleString("id-ID"),
    row.cipherBytes.toLocaleString("id-ID"),
    row.encryptMs.toFixed(5),
    row.decryptMs.toFixed(5),
  ]);

  console.log("## Benchmark AES-256-GCM");
  console.log(`Rata-rata ${ITERATIONS} iterasi per skenario.\n`);
  console.log("| Kata | Plaintext (byte) | Ciphertext (byte) | Enkripsi rata-rata (ms) | Dekripsi rata-rata (ms) |");
  console.log("| ---: | ---: | ---: | ---: | ---: |");
  for (const row of tableRows) {
    console.log(`| ${row.join(" | ")} |`);
  }

  const tamperContext = "ethiguard:benchmark:v1:tamper";
  const tamperPayload = encryptText(
    "Uji integritas ciphertext EthiGuard",
    tamperContext,
  ).encrypted;
  const [iv, authTag, cipherText] = tamperPayload.split(":");
  const changedLastDigit = cipherText.endsWith("0") ? "1" : "0";
  const tamperedPayload = `${iv}:${authTag}:${cipherText.slice(0, -1)}${changedLastDigit}`;
  let tamperResult = "GAGAL";

  try {
    decryptText(tamperedPayload, tamperContext);
  } catch (error) {
    if (error instanceof Error && error.message === tamperDetectedMessage) {
      tamperResult = "LULUS — TAMPER_DETECTED";
    } else {
      throw error;
    }
  }

  console.log("\n## Uji integritas");
  console.log("| Skenario | Hasil |");
  console.log("| --- | --- |");
  console.log(`| Satu karakter ciphertext diubah | ${tamperResult} |`);
  if (tamperResult === "GAGAL") {
    throw new Error("Tamper test gagal: ciphertext yang diubah berhasil didekripsi.");
  }
}

await main();
