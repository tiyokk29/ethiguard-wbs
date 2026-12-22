import { ReportForm } from "@/components/ReportForm";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata = {
  title: "Buat laporan — EthiGuard WBS",
};

export default function ReportPage() {
  return (
    <>
    <SiteHeader />
    <main className="form-page" id="main-content">
      <div className="page-wrap form-layout">
        <aside className="form-intro">
          <p className="eyebrow">
            <span aria-hidden="true" className="live-dot" />
            Kanal pelaporan
          </p>
          <h1>Buat laporan pelanggaran.</h1>
          <p>
            Jelaskan kejadian dengan fakta yang Anda ketahui. Laporan akan
            dienkripsi di server sebelum disimpan.
          </p>
          <div className="privacy-note">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 3 19 6v5c0 4.7-2.8 8-7 10-4.2-2-7-5.3-7-10V6l7-3Z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="m9 12 2 2 4-4"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
            <span>
              Kode tiket ditampilkan satu kali setelah pengiriman. Simpan kode
              itu untuk melacak laporan.
            </span>
          </div>
        </aside>
        <ReportForm />
      </div>
    </main>
    </>
  );
}
