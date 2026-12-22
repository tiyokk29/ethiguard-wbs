import { TrackingForm } from "@/components/TrackingForm";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata = {
  title: "Lacak laporan — EthiGuard WBS",
};

export default function TrackingPage() {
  return (
    <>
    <SiteHeader />
    <main className="form-page" id="main-content">
      <div className="page-wrap tracking-layout">
        <p className="eyebrow">
          <span aria-hidden="true" className="live-dot" />
          Pelacakan laporan
        </p>
        <h1>Lacak status laporan.</h1>
        <p className="tracking-lead">
          Masukkan kode tiket yang Anda terima setelah mengirim laporan. Kode
          tiket bersifat pribadi.
        </p>
        <TrackingForm />
      </div>
    </main>
    </>
  );
}
