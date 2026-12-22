import { NextResponse } from "next/server";
import { z } from "zod";

const MAX_JSON_BYTES = 128 * 1024;

export async function readJsonBody(
  request: Request,
): Promise<{ success: true; data: unknown } | { success: false; response: NextResponse }> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_JSON_BYTES) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Ukuran permintaan melebihi batas 128 KB." },
        { status: 413 },
      ),
    };
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Isi permintaan tidak ditemukan." },
        { status: 400 },
      ),
    };
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    totalBytes += value.byteLength;
    if (totalBytes > MAX_JSON_BYTES) {
      await reader.cancel();
      return {
        success: false,
        response: NextResponse.json(
          { error: "Ukuran permintaan melebihi batas 128 KB." },
          { status: 413 },
        ),
      };
    }
    chunks.push(value);
  }

  const body = Buffer.concat(chunks).toString("utf8");
  try {
    return { success: true, data: JSON.parse(body) as unknown };
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Isi permintaan harus berupa JSON yang valid." },
        { status: 400 },
      ),
    };
  }
}

export function validationError(error: z.ZodError): NextResponse {
  return NextResponse.json(
    {
      error: "Periksa kembali data yang dikirim.",
      fields: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    },
    { status: 400 },
  );
}

export function requireSameOrigin(request: Request): boolean {
  const expectedOrigin = new URL(request.url).origin;
  const origin = request.headers.get("origin");

  if (origin) {
    return origin === expectedOrigin;
  }

  const referer = request.headers.get("referer");
  if (!referer) {
    return false;
  }

  try {
    return new URL(referer).origin === expectedOrigin;
  } catch {
    return false;
  }
}
