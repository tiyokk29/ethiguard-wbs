import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { AdminTopbar } from "@/components/AdminTopbar";
import { ReportWorkspace } from "@/components/ReportWorkspace";
import { inspectEncryptedField } from "@/lib/admin-report";
import { prisma } from "@/lib/prisma";
import { reportFieldAad } from "@/lib/encryption-context";
import { getAdminSession } from "@/lib/session";
import { reportIdSchema, reportStatusSchema } from "@/lib/validation";

type ReportPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminReportPage({ params }: ReportPageProps) {
  const admin = await getAdminSession();
  if (!admin) {
    redirect("/admin/login");
  }

  const routeParams = await params;
  const parsedId = reportIdSchema.safeParse(routeParams.id);
  if (!parsedId.success) {
    notFound();
  }

  const report = await prisma.report.findUnique({
    where: { id: parsedId.data },
  });
  if (!report) {
    notFound();
  }
  const status = reportStatusSchema.parse(report.status);

  const fields = [
    inspectEncryptedField(
      "Identitas pelapor",
      report.encryptedIdentity,
      reportFieldAad(report.id, "identity"),
    ),
    inspectEncryptedField(
      "Judul laporan",
      report.encryptedTitle,
      reportFieldAad(report.id, "title"),
    ),
    inspectEncryptedField(
      "Kronologi",
      report.encryptedDescription,
      reportFieldAad(report.id, "description"),
    ),
    inspectEncryptedField(
      "Catatan bukti",
      report.encryptedEvidenceNote,
      reportFieldAad(report.id, "evidenceNote"),
    ),
    inspectEncryptedField(
      "Catatan investigator",
      report.encryptedAdminNote,
      reportFieldAad(report.id, "adminNote"),
    ),
  ];
  const identityField = fields[0];
  let identity: string | null = null;
  if (identityField.plaintext) {
    try {
      const parsedIdentity = JSON.parse(identityField.plaintext) as {
        name?: string;
        email?: string;
      };
      identity = [parsedIdentity.name, parsedIdentity.email]
        .filter(Boolean)
        .join(" · ");
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error;
      }
      identity = identityField.plaintext;
    }
  }

  return (
    <>
      <AdminTopbar name={admin.name} />
      <main className="admin-main" id="main-content">
        <div className="page-wrap">
          <Link className="detail-back" href="/admin">
            <span aria-hidden="true">←</span> Kembali ke daftar laporan
          </Link>
          <ReportWorkspace
            report={{
              id: report.id,
              ticketCode: report.ticketCode,
              category: report.category,
              status,
              isAnonymous: report.isAnonymous,
              createdAt: report.createdAt.toISOString(),
              createdAtLabel: new Intl.DateTimeFormat("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Jakarta",
              }).format(report.createdAt),
              updatedAt: report.updatedAt.toISOString(),
              updatedAtLabel: new Intl.DateTimeFormat("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Jakarta",
              }).format(report.updatedAt),
              encryptionTimeMs: report.encryptionTimeMs,
              identity,
              title: fields[1].plaintext,
              description: fields[2].plaintext,
              evidenceNote: fields[3].plaintext,
              adminNote: fields[4].plaintext,
              integrity: fields.every((field) => field.integrity !== "failed"),
              identityIntegrity: fields[0].integrity !== "failed",
              evidenceIntegrity: fields[3].integrity !== "failed",
              fields,
            }}
          />
        </div>
      </main>
    </>
  );
}
