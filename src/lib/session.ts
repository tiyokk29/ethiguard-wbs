import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "ethiguard_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

type SessionPayload = {
  adminId: string;
  expiresAt: number;
};

function getSessionSecret(): Buffer {
  const value = process.env.SESSION_SECRET;
  if (!value || !/^[\da-fA-F]{64}$/.test(value)) {
    throw new Error(
      "SESSION_SECRET harus berisi tepat 64 karakter heksadesimal (32 byte).",
    );
  }
  return Buffer.from(value, "hex");
}

function sign(encodedPayload: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("hex");
}

function encodeSession(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

function decodeSession(value: string): SessionPayload | null {
  const [encodedPayload, signature, extra] = value.split(".");
  if (!encodedPayload || !signature || extra || !/^[\da-f]{64}$/.test(signature)) {
    return null;
  }

  const expected = Buffer.from(sign(encodedPayload), "hex");
  const actual = Buffer.from(signature, "hex");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;
    if (
      typeof payload.adminId !== "string" ||
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return { adminId: payload.adminId, expiresAt: payload.expiresAt };
  } catch {
    return null;
  }
}

export async function createAdminSession(adminId: string): Promise<void> {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, encodeSession({ adminId, expiresAt }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const payload = decodeSession(token);
  if (!payload) {
    return null;
  }

  return prisma.admin.findUnique({
    where: { id: payload.adminId },
    select: { id: true, username: true, name: true },
  });
}
