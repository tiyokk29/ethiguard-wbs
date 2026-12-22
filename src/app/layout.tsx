import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EthiGuard WBS — Sistem Pengaduan Etika Profesi",
  description:
    "Sampaikan laporan pelanggaran etika profesi dan pantau tindak lanjutnya dengan kode tiket.",
  other: {
    "page-type": "software",
    "site-kind": "software",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F1115",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" data-type="software" data-site-kind="software">
      <body>
        <a className="skip-link" href="#main-content">
          Lewati ke konten
        </a>
        {children}
      </body>
    </html>
  );
}
