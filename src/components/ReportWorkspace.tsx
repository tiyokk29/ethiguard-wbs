"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { reportStatuses, type ReportStatus } from "@/lib/validation";
import type { InspectorField } from "@/lib/report-types";

type ReportWorkspaceData = {
  id: string;
  ticketCode: string;
  category: string;
  status: ReportStatus;
  isAnonymous: boolean;
  createdAt: string;
  createdAtLabel: string;
  updatedAt: string;
  updatedAtLabel: string;
  encryptionTimeMs: number;
  identity: string | null;
  title: string | null;
  description: string | null;
  evidenceNote: string | null;
  adminNote: string | null;
  integrity: boolean;
  identityIntegrity: boolean;
  evidenceIntegrity: boolean;
  fields: InspectorField[];
};

const statusNames: Record<ReportStatus, string> = {
  PENDING: "Menunggu",
  INVESTIGATING: "Diinvestigasi",
  RESOLVED: "Selesai",
  REJECTED: "Ditolak",
};

export function ReportWorkspace({ report }: { report: ReportWorkspaceData }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"report" | "inspector">("report");
  const [status, setStatus] = useState<ReportStatus>(report.status);
  const [adminNote, setAdminNote] = useState(report.adminNote ?? "");
  const [adminNoteChanged, setAdminNoteChanged] = useState(false);
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setStatus(report.status);
    setAdminNote(report.adminNote ?? "");
    setAdminNoteChanged(false);
  }, [report.status, report.adminNote]);

  async function saveUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSaving(true);

    try {
      const response = await fetch(`/api/admin/reports/${report.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          ...(adminNoteChanged ? { adminNote } : {}),
        }),
      });
      const result = (await response.json()) as {
        error?: string;
        status?: ReportStatus;
      };
      if (!response.ok || !result.status) {
        setMessage(result.error ?? "Perubahan belum tersimpan.");
        return;
      }

      setMessage("Perubahan laporan tersimpan.");
      router.refresh();
    } catch {
      setMessage("Koneksi terputus. Periksa jaringan lalu coba kembali.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <div className="detail-header">
        <div>
          <p className="eyebrow">{report.category}</p>
          <h1>{report.title ?? "Judul tidak dapat diverifikasi"}</h1>
          <p>
            <span translate="no">{report.ticketCode}</span> · Dikirim{" "}
            {report.createdAtLabel} · Diperbarui{" "}
            {report.updatedAtLabel}
          </p>
        </div>
        <StatusBadge status={report.status} />
      </div>

      {!report.integrity && (
        <p className="integrity-alert" role="alert">
          TAMPER_DETECTED: satu atau lebih data terenkripsi gagal diverifikasi.
          Konten yang tidak valid tidak ditampilkan.
        </p>
      )}

      <div className="detail-tabs" role="tablist" aria-label="Konten laporan">
        <button
          aria-controls="report-tab-panel"
          aria-selected={activeTab === "report"}
          className={activeTab === "report" ? "detail-tab detail-tab--active" : "detail-tab"}
          id="report-tab"
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              setActiveTab("inspector");
              document.getElementById("inspector-tab")?.focus();
            }
          }}
          onClick={() => setActiveTab("report")}
          role="tab"
          tabIndex={activeTab === "report" ? 0 : -1}
          type="button"
        >
          Isi laporan
        </button>
        <button
          aria-controls="inspector-tab-panel"
          aria-selected={activeTab === "inspector"}
          className={activeTab === "inspector" ? "detail-tab detail-tab--active" : "detail-tab"}
          id="inspector-tab"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              setActiveTab("report");
              document.getElementById("report-tab")?.focus();
            }
          }}
          onClick={() => setActiveTab("inspector")}
          role="tab"
          tabIndex={activeTab === "inspector" ? 0 : -1}
          type="button"
        >
          Inspector Kriptografi
          <span>Data jurnal</span>
        </button>
      </div>

      {activeTab === "report" ? (
        <div
          aria-labelledby="report-tab"
          className="detail-layout"
          id="report-tab-panel"
          role="tabpanel"
        >
          <div className="panel detail-content">
            <section>
              <h2>Identitas pelapor</h2>
              {report.isAnonymous ? (
                <p className="detail-placeholder">Anonim penuh</p>
              ) : !report.identityIntegrity ? (
                <p className="detail-placeholder">Identitas tidak dapat diverifikasi.</p>
              ) : report.identity ? (
                <p className="detail-text">{report.identity}</p>
              ) : (
                <p className="detail-placeholder">Identitas tidak disertakan.</p>
              )}
            </section>
            <section>
              <h2>Kronologi</h2>
              {report.description ? (
                <p className="detail-text">{report.description}</p>
              ) : (
                <p className="detail-placeholder">Kronologi tidak dapat diverifikasi.</p>
              )}
            </section>
            <section>
              <h2>Catatan atau tautan bukti</h2>
              {report.evidenceNote ? (
                <p className="detail-text">{report.evidenceNote}</p>
              ) : !report.evidenceIntegrity ? (
                <p className="detail-placeholder">Catatan bukti tidak dapat diverifikasi.</p>
              ) : (
                <p className="detail-placeholder">Tidak ada catatan bukti.</p>
              )}
            </section>
          </div>

          <form className="panel detail-controls" onSubmit={saveUpdate}>
            <h2>Tindak lanjut investigator</h2>
            <div className="field">
              <label htmlFor="report-status">Status laporan</label>
              <select
                id="report-status"
                onChange={(event) =>
                  setStatus(event.target.value as ReportStatus)
                }
                value={status}
              >
                {reportStatuses.map((value) => (
                  <option key={value} value={value}>{statusNames[value]}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="admin-note">Catatan balasan</label>
              <textarea
                id="admin-note"
                maxLength={20_000}
                name="adminNote"
                onChange={(event) => {
                  setAdminNote(event.target.value);
                  setAdminNoteChanged(true);
                }}
                placeholder="Tulis informasi tindak lanjut untuk pelapor…"
                value={adminNote}
              />
              <span className="field-hint">Catatan dienkripsi sebelum disimpan.</span>
            </div>
            <button className="button button--blue" disabled={isSaving} type="submit">
              {isSaving ? "Menyimpan…" : "Simpan tindak lanjut"}
            </button>
            <p aria-live="polite" className="form-status">{message}</p>
          </form>
        </div>
      ) : (
        <section
          aria-labelledby="inspector-tab"
          className="inspector panel"
          id="inspector-tab-panel"
          role="tabpanel"
        >
          <div className="inspector__header">
            <div>
              <h2>Inspector Kriptografi (Data Jurnal)</h2>
              <p>
                Payload tersimpan memakai format IV, Auth Tag, dan ciphertext
                dalam heksadesimal.
              </p>
            </div>
            <span className={report.integrity ? "integrity-ok" : "integrity-failed"}>
              {report.integrity ? "✓ Auth Tag terverifikasi" : "× Integritas gagal"}
            </span>
          </div>
          <div className="inspector-summary">
            <div>
              <span>Waktu enkripsi total</span>
              <strong>{report.encryptionTimeMs.toFixed(4)} ms</strong>
            </div>
            <div>
              <span>Field dienkripsi</span>
              <strong>{report.fields.filter((field) => field.encrypted).length}</strong>
            </div>
            <div>
              <span>Algoritma</span>
              <strong>AES-256-GCM</strong>
            </div>
          </div>
          <div className="inspector-list">
            {report.fields.map((field) => (
              <article className="inspector-row" key={field.label}>
                <div className="inspector-row__title">
                  <span>{field.label}</span>
                  {field.encrypted ? (
                    <span className={field.integrity === "verified" ? "integrity-ok" : "integrity-failed"}>
                      {field.integrity === "verified" ? "Auth Tag valid" : "Auth Tag gagal"}
                    </span>
                  ) : (
                    <span className="inspector-row__sizes">Tidak ada data</span>
                  )}
                </div>
                <div className="inspector-row__columns">
                  <div className="inspector-cell inspector-cell--plain">
                    <span>Plaintext · {field.plainBytes ?? "—"} byte</span>
                    <pre>{field.plaintext ?? (field.encrypted ? "Tidak dapat diverifikasi" : "—")}</pre>
                  </div>
                  <div className="inspector-cell">
                    <span>
                      Ciphertext · {field.cipherBytes ?? "—"} byte
                      {field.storedBytes !== null ? ` · DB ${field.storedBytes} byte` : ""}
                    </span>
                    <pre>{field.encrypted ?? "—"}</pre>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <p className="inspector-footnote">
            Byte ciphertext menghitung payload biner; ukuran DB menghitung string
            heksadesimal yang tersimpan.
          </p>
        </section>
      )}
    </>
  );
}
