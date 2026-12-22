import { NextResponse } from "next/server";
import { encryptText } from "@/lib/crypto";
import { reportFieldAad } from "@/lib/encryption-context";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  requireSameOrigin,
  validationError,
} from "@/lib/http";
import { getAdminSession } from "@/lib/session";
import { reportIdSchema, reportUpdateSchema } from "@/lib/validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }
  if (!requireSameOrigin(request)) {
    return NextResponse.json({ error: "Permintaan lintas situs ditolak." }, { status: 403 });
  }

  const { id } = await params;
  const parsedId = reportIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "ID laporan tidak valid." }, { status: 400 });
  }

  const body = await readJsonBody(request);
  if (!body.success) {
    return body.response;
  }

  const parsed = reportUpdateSchema.safeParse(body.data);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const report = await prisma.report.findUnique({
    where: { id: parsedId.data },
    select: { id: true },
  });
  if (!report) {
    return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
  }

  const updateData: {
    status: (typeof parsed.data)["status"];
    encryptedAdminNote?: string | null;
    encryptionTimeMs?: { increment: number };
  } = { status: parsed.data.status };

  if (parsed.data.adminNote !== undefined) {
    if (parsed.data.adminNote.length === 0) {
      updateData.encryptedAdminNote = null;
    } else {
      const encryptedNote = encryptText(
        parsed.data.adminNote,
        reportFieldAad(report.id, "adminNote"),
      );
      updateData.encryptedAdminNote = encryptedNote.encrypted;
      updateData.encryptionTimeMs = { increment: encryptedNote.durationMs };
    }
  }

  const updated = await prisma.report.update({
    where: { id: report.id },
    data: updateData,
    select: { status: true, updatedAt: true },
  });

  return NextResponse.json({
    status: updated.status,
    updatedAt: updated.updatedAt.toISOString(),
    integrity: "verified",
  });
}
