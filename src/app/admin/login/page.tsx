import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { SiteHeader } from "@/components/SiteHeader";
import { getAdminSession } from "@/lib/session";

export const metadata = {
  title: "Masuk investigator — EthiGuard WBS",
};

export default async function AdminLoginPage() {
  if (await getAdminSession()) {
    redirect("/admin");
  }

  return (
    <>
    <SiteHeader />
    <main className="auth-layout" id="main-content">
      <section className="auth-intro">
        <p className="eyebrow">
          <span aria-hidden="true" className="live-dot" />
          Area investigator
        </p>
        <h1>Dashboard penanganan laporan.</h1>
        <p>
          Akses laporan dibatasi untuk akun admin yang terdaftar. Isi laporan
          didekripsi hanya setelah sesi diverifikasi di server.
        </p>
      </section>
      <AdminLoginForm />
    </main>
    </>
  );
}
