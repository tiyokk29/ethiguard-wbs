import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminTopbar } from "@/components/AdminTopbar";
import { StatusBadge, statusLabels } from "@/components/StatusBadge";
import { inspectEncryptedField } from "@/lib/admin-report";
import { prisma } from "@/lib/prisma";
import { reportFieldAad } from "@/lib/encryption-context";
import { getAdminSession } from "@/lib/session";
import {
  reportStatuses,
  reportStatusFilterSchema,
  reportStatusSchema,
} from "@/lib/validation";

type DashboardProps = {
  searchParams: Promise<{ status?: string; invalidFilter?: string }>;
};

export const metadata = {
  title: "Dashboard investigator — EthiGuard WBS",
};

export default async function AdminDashboard({ searchParams }: DashboardProps) {
  const admin = await getAdminSession();
  if (!admin) {
    redirect("/admin/login");
  }

  const params = await searchParams;
  const parsedFilter = reportStatusFilterSchema.safeParse({
    status: params.status || undefined,
  });
  if (!parsedFilter.success) {
    redirect("/admin?invalidFilter=1");
  }
  const activeStatus = parsedFilter.data.status;

  const [total, pending, investigating, resolved, reports] = await Promise.all([
    prisma.report.count(),
    prisma.report.count({ where: { status: "PENDING" } }),
    prisma.report.count({ where: { status: "INVESTIGATING" } }),
    prisma.report.count({ where: { status: "RESOLVED" } }),
    prisma.report.findMany({
      where: activeStatus ? { status: activeStatus } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        ticketCode: true,
        category: true,
        encryptedTitle: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  return (
    <>
      <AdminTopbar name={admin.name} />
      <main className="admin-main" id="main-content">
        <div className="page-wrap">
          {params.invalidFilter === "1" && (
            <p className="integrity-alert" role="alert">
              Filter status tidak valid. Daftar menampilkan semua laporan.
            </p>
          )}
          <div className="admin-topline">
            <div>
              <p className="eyebrow">Ruang kerja investigator</p>
              <h1>Daftar laporan</h1>
              <p>Konten laporan didekripsi di server setelah sesi diverifikasi.</p>
            </div>
            <div className="admin-topline__actions">
              <Link className="button button--quiet" href="/">
                Lihat situs
              </Link>
            </div>
          </div>

          <section aria-label="Ringkasan laporan" className="stat-grid">
            <article className="stat-card">
              <span>Total laporan</span>
              <strong>{total}</strong>
            </article>
            <article className="stat-card">
              <span>Menunggu</span>
              <strong>{pending}</strong>
            </article>
            <article className="stat-card">
              <span>Diinvestigasi</span>
              <strong>{investigating}</strong>
            </article>
            <article className="stat-card">
              <span>Selesai</span>
              <strong>{resolved}</strong>
            </article>
          </section>

          <section aria-labelledby="report-list-title" className="panel report-list">
            <div className="report-list__header">
              <h2 id="report-list-title">Laporan masuk</h2>
              <form action="/admin" className="report-list__filter" method="get">
                <label className="sr-only" htmlFor="status-filter">Filter status laporan</label>
                <select
                  className="status-filter"
                  defaultValue={activeStatus ?? ""}
                  id="status-filter"
                  name="status"
                >
                  <option value="">Semua status</option>
                  {reportStatuses.map((status) => (
                    <option key={status} value={status}>{statusLabels[status]}</option>
                  ))}
                </select>
                <button className="button button--quiet" type="submit">
                  Terapkan
                </button>
              </form>
            </div>

            {reports.length === 0 ? (
              <div className="empty-state">
                <h2>Belum ada laporan</h2>
                <p>Laporan yang dikirim akan muncul di daftar ini.</p>
              </div>
            ) : (
              reports.map((report) => {
                const title = inspectEncryptedField(
                  "Judul",
                  report.encryptedTitle,
                  reportFieldAad(report.id, "title"),
                );
                const status = reportStatusSchema.parse(report.status);
                return (
                  <Link
                    className="report-row"
                    href={`/admin/reports/${report.id}`}
                    key={report.id}
                  >
                    <div>
                      <div className="report-row__title">
                        {title.plaintext ?? "Judul tidak dapat diverifikasi"}
                      </div>
                      <div className="report-row__meta" translate="no">
                        {report.ticketCode}
                      </div>
                    </div>
                    <div className="report-row__category">{report.category}</div>
                    <div className="report-row__date">
                      {new Intl.DateTimeFormat("id-ID", {
                        dateStyle: "medium",
                        timeZone: "Asia/Jakarta",
                      }).format(report.createdAt)}
                    </div>
                    <span className="report-row__status">
                      <StatusBadge status={status} />
                    </span>
                    <span className="report-row__open">Buka laporan ↗</span>
                  </Link>
                );
              })
            )}
          </section>
        </div>
      </main>
    </>
  );
}
