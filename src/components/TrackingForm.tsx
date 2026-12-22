"use client";

import { useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import type { ReportStatus } from "@/lib/validation";

type TrackingResult = {
  ticketCode: string;
  category: string;
  status: ReportStatus;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
};

export function TrackingForm() {
  const [ticketCode, setTicketCode] = useState("");
  const [result, setResult] = useState<TrackingResult | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(null);
    setError("");
    setIsLoading(true);

    try {
      const response = await fetch(
        `/api/reports/track?ticketCode=${encodeURIComponent(ticketCode.trim().toUpperCase())}`,
      );
      const body = (await response.json()) as TrackingResult | { error?: string };
      if (!response.ok || !("ticketCode" in body)) {
        setError("error" in body ? body.error ?? "Laporan tidak ditemukan." : "Laporan tidak ditemukan.");
        return;
      }
      setResult(body);
    } catch {
      setError("Koneksi terputus. Periksa jaringan lalu coba kembali.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div>
      <form className="panel tracking-form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="tracking-code">Kode tiket laporan</label>
        <input
          autoComplete="off"
          className="tracking-input"
          id="tracking-code"
          maxLength={13}
          name="ticketCode"
          onChange={(event) => setTicketCode(event.target.value.toUpperCase())}
          placeholder="Contoh: WBS-XXXX-XXXX…"
          spellCheck={false}
          value={ticketCode}
        />
        <button className="button button--blue" disabled={isLoading} type="submit">
          {isLoading ? "Mencari…" : "Lacak laporan"}
        </button>
      </form>
      {error && <p aria-live="polite" className="form-status">{error}</p>}

      {result && (
        <section aria-live="polite" className="panel tracking-card">
          <div className="tracking-card__top">
            <div>
              <span className="field-hint">Kode tiket</span>
              <h2 translate="no">{result.ticketCode}</h2>
            </div>
            <StatusBadge status={result.status} />
          </div>
          <div className="tracking-meta">
            <div>
              <span>Kategori</span>
              <strong>{result.category}</strong>
            </div>
            <div>
              <span>Dikirim</span>
              <strong>
                {new Intl.DateTimeFormat("id-ID", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Asia/Jakarta",
                }).format(new Date(result.createdAt))}
              </strong>
            </div>
          </div>
          <div className="admin-note">
            <h3>Tanggapan investigator</h3>
            <p>{result.adminNote ?? "Belum ada tanggapan untuk laporan ini."}</p>
          </div>
        </section>
      )}
    </div>
  );
}
