import { NextResponse } from "next/server";
import { inspectEncryptedField } from "@/lib/admin-report";
import { prisma } from "@/lib/prisma";
import { reportFieldAad } from "@/lib/encryption-context";
import type { InspectorField } from "@/lib/report-types";
import { getAdminSession } from "@/lib/session";
import {
  reportStatusFilterSchema,
  reportStatusSchema,
  type ReportStatus,
} from "@/lib/validation";

type ReportListItem = {
  id: string;
  ticketCode: string;
  category: string;
  title: string | null;
  integrity: InspectorField["integrity"];
  status: ReportStatus;
  createdAt: string;
};

export async function GET(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  const statusValue = new URL(request.url).searchParams.get("status") ?? undefined;
  const parsed = reportStatusFilterSchema.safeParse({ status: statusValue });
  if (!parsed.success) {
    return NextResponse.json({ error: "Filter status tidak valid." }, { status: 400 });
  }

  const reports = await prisma.report.findMany({
    where: parsed.data.status ? { status: parsed.data.status } : undefined,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      ticketCode: true,
      category: true,
      encryptedTitle: true,
      status: true,
      createdAt: true,
    },
  });

  const result: ReportListItem[] = [];
  for (const report of reports) {
    const status = reportStatusSchema.safeParse(report.status);
    if (!status.success) {
      console.error("Status laporan tidak valid di database.", {
        ticketCode: report.ticketCode,
      });
      return NextResponse.json(
        { error: "Status satu atau lebih laporan tidak dapat diverifikasi." },
        { status: 500 },
      );
    }

    const title = inspectEncryptedField(
      "Judul",
      report.encryptedTitle,
      reportFieldAad(report.id, "title"),
    );
    result.push({
      id: report.id,
      ticketCode: report.ticketCode,
      category: report.category,
      title: title.plaintext,
      integrity: title.integrity,
      status: status.data,
      createdAt: report.createdAt.toISOString(),
    });
  }

  return NextResponse.json(result);
}
