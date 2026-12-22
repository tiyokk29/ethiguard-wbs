"use client";

import { useState, type FormEvent } from "react";
import {
  reportCategories,
  reportSubmissionSchema,
} from "@/lib/validation";

type FieldErrors = Record<string, string>;

const errorFieldIds: Record<string, string> = {
  category: "report-category",
  title: "report-title",
  description: "report-description",
  evidenceNote: "report-evidence",
  "identity.name": "report-name",
  "identity.email": "report-email",
};

export function ReportForm() {
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [ticketCode, setTicketCode] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [statusMessage, setStatusMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage("");
    setErrors({});
    setCopied(false);

    const formData = new FormData(event.currentTarget);
    const payload = {
      isAnonymous,
      category: formData.get("category"),
      title: formData.get("title"),
      description: formData.get("description"),
      evidenceNote: formData.get("evidenceNote") || undefined,
      ...(!isAnonymous
        ? {
            identity: {
              name: formData.get("name") || "",
              email: formData.get("email") || "",
            },
          }
        : {}),
    };
    const parsed = reportSubmissionSchema.safeParse(payload);

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        nextErrors[key] ??= issue.message;
      }
      setErrors(nextErrors);
      setStatusMessage("Periksa kembali kolom yang ditandai.");
      const firstInvalidField = errorFieldIds[
        parsed.error.issues[0]?.path.join(".") ?? ""
      ];
      if (firstInvalidField) {
        document.getElementById(firstInvalidField)?.focus();
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = (await response.json()) as {
        ticketCode?: string;
        error?: string;
        fields?: Array<{ path: string; message: string }>;
      };

      if (!response.ok || !result.ticketCode) {
        if (result.fields) {
          const nextErrors = Object.fromEntries(
            result.fields.map((field) => [field.path, field.message]),
          );
          setErrors(nextErrors);
          const firstInvalidField = errorFieldIds[result.fields[0]?.path ?? ""];
          if (firstInvalidField) {
            document.getElementById(firstInvalidField)?.focus();
          }
        }
        setStatusMessage(
          result.error ?? "Laporan belum berhasil dikirim. Coba kembali.",
        );
        return;
      }

      setTicketCode(result.ticketCode);
    } catch {
      setStatusMessage("Koneksi terputus. Periksa jaringan lalu coba kembali.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function copyTicket() {
    if (!ticketCode) return;
    try {
      await navigator.clipboard.writeText(ticketCode);
      setCopied(true);
    } catch {
      setStatusMessage(
        "Kode tiket tidak dapat disalin otomatis. Pilih dan salin kodenya.",
      );
    }
  }

  if (ticketCode) {
    return (
      <section aria-labelledby="success-title" className="success-panel">
        <span aria-hidden="true" className="success-icon">✓</span>
        <p className="eyebrow">Laporan tersimpan</p>
        <h2 id="success-title">Simpan kode tiket ini.</h2>
        <p>
          Gunakan kode ini untuk melihat status dan tanggapan investigator.
          Kode tidak dapat dipulihkan jika hilang.
        </p>
        <div className="ticket-code">
          <code translate="no">{ticketCode}</code>
          <button onClick={copyTicket} type="button">
            {copied ? "Tersalin" : "Salin kode"}
          </button>
        </div>
        {statusMessage && (
          <p aria-live="polite" className="form-status">
            {statusMessage}
          </p>
        )}
        <p className="ticket-warning">
          <span aria-hidden="true">!</span>
          Simpan kode di tempat pribadi. Siapa pun yang memiliki kode dapat
          melihat status laporan.
        </p>
      </section>
    );
  }

  return (
    <form className="form-panel" onSubmit={handleSubmit} noValidate>
      <div className="form-panel__heading">
        <div>
          <h2>Detail laporan</h2>
          <p>Kolom bertanda wajib harus diisi.</p>
        </div>
        <span className="secure-label">
          <span aria-hidden="true" className="live-dot" />
          Dienkripsi di server
        </span>
      </div>

      <fieldset className="mode-switch">
        <legend className="sr-only">Pilih mode identitas</legend>
        <label className="mode-option">
          <input
            checked={isAnonymous}
            name="report-mode"
            onChange={() => setIsAnonymous(true)}
            type="radio"
          />
          Anonim penuh
        </label>
        <label className="mode-option">
          <input
            checked={!isAnonymous}
            name="report-mode"
            onChange={() => setIsAnonymous(false)}
            type="radio"
          />
          Rahasia
        </label>
      </fieldset>

      {!isAnonymous && (
        <div className="field-row field-row--identity">
          <div className="field">
            <label htmlFor="report-name">
              Nama <span>(opsional)</span>
            </label>
            <input
              aria-describedby={errors["identity.name"] ? "name-error" : undefined}
              aria-invalid={Boolean(errors["identity.name"])}
              autoComplete="name"
              id="report-name"
              maxLength={120}
              name="name"
              placeholder="Nama Anda…"
              type="text"
            />
            <span className="field-error" id="name-error">{errors["identity.name"]}</span>
          </div>
          <div className="field">
            <label htmlFor="report-email">
              Email <span>(opsional)</span>
            </label>
            <input
              aria-describedby={errors["identity.email"] ? "email-error" : undefined}
              aria-invalid={Boolean(errors["identity.email"])}
              autoComplete="email"
              id="report-email"
              maxLength={254}
              name="email"
              placeholder="nama@contoh.id…"
              spellCheck={false}
              type="email"
            />
            <span className="field-error" id="email-error">{errors["identity.email"]}</span>
          </div>
        </div>
      )}

      <div className="form-fields">
        <div className="field">
          <label htmlFor="report-category">Kategori <span>(wajib)</span></label>
          <select
            aria-describedby={errors.category ? "category-error" : undefined}
            aria-invalid={Boolean(errors.category)}
            defaultValue=""
            id="report-category"
            name="category"
            required
          >
            <option disabled value="">Pilih kategori laporan</option>
            {reportCategories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <span className="field-error" id="category-error">{errors.category}</span>
        </div>
        <div className="field">
          <label htmlFor="report-title">Judul laporan <span>(wajib)</span></label>
          <input
            aria-describedby={errors.title ? "title-error" : undefined}
            aria-invalid={Boolean(errors.title)}
            autoComplete="off"
            id="report-title"
            maxLength={160}
            name="title"
            placeholder="Ringkas inti pelanggaran…"
            required
            type="text"
          />
          <span className="field-error" id="title-error">{errors.title}</span>
        </div>
        <div className="field">
          <label htmlFor="report-description">Kronologi <span>(wajib)</span></label>
          <textarea
            aria-describedby={
              errors.description ? "description-error description-hint" : "description-hint"
            }
            aria-invalid={Boolean(errors.description)}
            id="report-description"
            maxLength={20_000}
            name="description"
            placeholder="Tuliskan apa yang terjadi, kapan, dan siapa yang terlibat…"
            required
            rows={6}
          />
          <span className="field-hint" id="description-hint">
            Hindari mencantumkan informasi yang tidak berkaitan dengan laporan.
          </span>
          <span className="field-error" id="description-error">{errors.description}</span>
        </div>
        <div className="field">
          <label htmlFor="report-evidence">Catatan atau tautan bukti <span>(opsional)</span></label>
          <textarea
            aria-describedby={errors.evidenceNote ? "evidence-error" : undefined}
            aria-invalid={Boolean(errors.evidenceNote)}
            className="field-textarea--short"
            id="report-evidence"
            maxLength={2_000}
            name="evidenceNote"
            placeholder="Tautan dokumen atau konteks bukti…"
            rows={3}
          />
          <span className="field-hint">Jangan masukkan kata sandi atau kunci akses.</span>
          <span className="field-error" id="evidence-error">{errors.evidenceNote}</span>
        </div>
        <div>
          <button
            className="button button--blue form-submit"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Mengirim laporan…" : "Kirim laporan"}
          </button>
          <p aria-live="polite" className="form-status">{statusMessage}</p>
          <p className="form-footnote">
            Kode tiket ditampilkan setelah laporan berhasil disimpan.
          </p>
        </div>
      </div>
    </form>
  );
}
