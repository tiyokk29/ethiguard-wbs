import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readJsonBody, requireSameOrigin, validationError } from "@/lib/http";
import { createAdminSession } from "@/lib/session";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!requireSameOrigin(request)) {
    return NextResponse.json({ error: "Permintaan lintas situs ditolak." }, { status: 403 });
  }

  const body = await readJsonBody(request);
  if (!body.success) {
    return body.response;
  }

  const parsed = loginSchema.safeParse(body.data);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const admin = await prisma.admin.findUnique({
    where: { username: parsed.data.username },
  });
  if (!admin || !(await compare(parsed.data.password, admin.passwordHash))) {
    return NextResponse.json(
      { error: "Nama pengguna atau kata sandi tidak sesuai." },
      { status: 401 },
    );
  }

  await createAdminSession(admin.id);
  return NextResponse.json({ ok: true });
}
