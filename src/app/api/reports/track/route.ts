import { NextResponse } from "next/server";
import { decryptText, tamperDetectedMessage } from "@/lib/crypto";
import { reportFieldAad } from "@/lib/encryption-context";
import { prisma } from "@/lib/prisma";
import {
  reportStatusSchema,
  trackingQuerySchema,
} from "@/lib/validation";

export async function GET(request: Request) {
  const query = trackingQuerySchema.safeParse({
    ticketCode: new URL(request.url).searchParams.get("ticketCode") ?? "",
  });
  if (!query.success) {
    return NextResponse.json(
      { error: "Masukkan kode tiket dengan format WBS-XXXX-XXXX." },
      { status: 400 },
    );
  }

  const report = await prisma.report.findUnique({
    where: { ticketCode: query.data.ticketCode },
    select: {
      id: true,
      ticketCode: true,
      category: true,
      status: true,
      encryptedAdminNote: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!report) {
    return NextResponse.json(
      { error: "Laporan dengan kode tersebut tidak ditemukan." },
      { status: 404 },
    );
  }

  const status = reportStatusSchema.safeParse(report.status);
  if (!status.success) {
    console.error("Status laporan tidak valid di database.", {
      ticketCode: report.ticketCode,
    });
    return NextResponse.json(
      { error: "Status laporan tidak dapat diverifikasi." },
      { status: 500 },
    );
  }

  let adminNote: string | null = null;
  if (report.encryptedAdminNote !== null) {
    try {
      adminNote = decryptText(
        report.encryptedAdminNote,
        reportFieldAad(report.id, "adminNote"),
      );
    } catch (error) {
      if (error instanceof Error && error.message === tamperDetectedMessage) {
        console.error("Integritas catatan admin gagal diverifikasi.", {
          ticketCode: report.ticketCode,
        });
        return NextResponse.json(
          { error: "Catatan tindak lanjut tidak dapat diverifikasi." },
          { status: 500 },
        );
      }
      throw error;
    }
  }

  return NextResponse.json({
    ticketCode: report.ticketCode,
    category: report.category,
    status: status.data,
    adminNote,
    createdAt: report.createdAt.toISOString(),
    updatedAt: report.updatedAt.toISOString(),
  });
}
