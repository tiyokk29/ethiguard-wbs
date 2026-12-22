import type { ReportStatus } from "@/lib/validation";

const statusLabels: Record<ReportStatus, string> = {
  PENDING: "Menunggu",
  INVESTIGATING: "Diinvestigasi",
  RESOLVED: "Selesai",
  REJECTED: "Ditolak",
};

export function StatusBadge({ status }: { status: ReportStatus }) {
  return (
    <span className={`status-badge status-badge--${status.toLowerCase()}`}>
      <span aria-hidden="true" className="status-badge__dot" />
      {statusLabels[status]}
    </span>
  );
}

export { statusLabels };
