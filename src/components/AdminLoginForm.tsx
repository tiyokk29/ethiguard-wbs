"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function AdminLoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.get("username"),
          password: formData.get("password"),
        }),
      });
      const result = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !result.ok) {
        setError(result.error ?? "Login tidak berhasil.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Koneksi terputus. Periksa jaringan lalu coba kembali.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="panel auth-form" onSubmit={handleSubmit} noValidate>
      <h2>Masuk ke dashboard</h2>
      <div className="field">
        <label htmlFor="admin-username">Nama pengguna</label>
        <input
          autoComplete="username"
          id="admin-username"
          maxLength={64}
          name="username"
          required
          spellCheck={false}
          type="text"
        />
      </div>
      <div className="field">
        <label htmlFor="admin-password">Kata sandi</label>
        <input
          autoComplete="current-password"
          id="admin-password"
          maxLength={128}
          name="password"
          required
          type="password"
        />
      </div>
      {error && <p aria-live="polite" className="auth-error">{error}</p>}
      <button className="button button--blue" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Memverifikasi…" : "Masuk"}
      </button>
    </form>
  );
}
