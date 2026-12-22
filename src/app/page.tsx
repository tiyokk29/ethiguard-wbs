import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function HomePage() {
  return (
    <>
    <SiteHeader />
    <main id="main-content">
      <section className="hero-section">
        <div className="page-wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">
              <span aria-hidden="true" className="live-dot" />
              Whistleblowing system · Etika profesi
            </p>
            <h1>
              Laporkan pelanggaran
              <br />
              <span>tanpa membuka identitas.</span>
            </h1>
            <p className="hero-lead">
              EthiGuard menyimpan isi laporan dengan enkripsi AES-256-GCM.
              Gunakan kode tiket untuk memantau tindak lanjut, tanpa membuat
              akun.
            </p>
            <div className="hero-actions">
              <Link className="button button--primary" href="/lapor">
                Buat Laporan Anonim
                <span aria-hidden="true">↗</span>
              </Link>
              <Link className="button button--quiet" href="/lacak">
                Lacak Status Laporan
              </Link>
            </div>
            <div className="hero-assurance">
              <span className="assurance-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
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
              </span>
              <span>
                Kunci disimpan di server
                <strong>Data sensitif dienkripsi sebelum disimpan</strong>
              </span>
            </div>
          </div>

          <div className="crypto-visual" aria-label="Alur perlindungan laporan">
            <div className="crypto-visual__top">
              <span className="crypto-visual__label">Alur perlindungan</span>
              <span className="crypto-visual__secure">
                <span aria-hidden="true" className="live-dot" />
                AES-256-GCM
              </span>
            </div>
            <div className="crypto-stage">
              <div className="crypto-node crypto-node--input">
                <span className="crypto-node__icon" aria-hidden="true">Aa</span>
                <span>
                  <strong>Isi laporan</strong>
                  <small>Plaintext hanya di server</small>
                </span>
              </div>
              <div className="crypto-connector" aria-hidden="true">
                <span />
              </div>
              <div className="crypto-node crypto-node--cipher">
                <span className="crypto-node__icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect
                      x="5"
                      y="10"
                      width="14"
                      height="10"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M8 10V7a4 4 0 0 1 8 0v3"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <circle cx="12" cy="15" r="1" fill="currentColor" />
                  </svg>
                </span>
                <span>
                  <strong>Enkripsi terautentikasi</strong>
                  <small>IV acak 12 byte · Auth Tag</small>
                </span>
              </div>
              <div className="crypto-connector" aria-hidden="true">
                <span />
              </div>
              <div className="crypto-node crypto-node--database">
                <span className="crypto-node__icon" aria-hidden="true">DB</span>
                <span>
                  <strong>SQLite</strong>
                  <small>Ciphertext tersimpan</small>
                </span>
                <span className="integrity-mark" aria-label="Integritas terverifikasi">
                  ✓
                </span>
              </div>
            </div>
            <div className="crypto-visual__footer">
              <span>ivHex : authTagHex : cipherTextHex</span>
              <span className="crypto-visual__live">Server-side only</span>
            </div>
          </div>
        </div>
        <div className="hero-bottom page-wrap">
          <span>Dirancang untuk pelaporan etika profesi</span>
          <span>Enkripsi · Integritas · Pelacakan tiket</span>
        </div>
      </section>

      <section className="section-block section-block--border">
        <div className="page-wrap">
          <div className="section-heading">
            <p className="eyebrow">Cara kerja</p>
            <h2>Isi laporan tetap terlindungi.</h2>
            <p>
              Hanya investigator yang masuk ke dashboard dapat membaca isi
              laporan.
            </p>
          </div>
          <div className="feature-grid">
            <article className="feature-item">
              <span className="feature-index">01</span>
              <h3>Pilih mode pelaporan</h3>
              <p>
                Kirim secara anonim, atau sertakan nama dan email secara
                opsional dalam mode rahasia.
              </p>
            </article>
            <article className="feature-item">
              <span className="feature-index">02</span>
              <h3>Isi dienkripsi di server</h3>
              <p>
                Identitas, judul, kronologi, bukti, dan catatan investigator
                disimpan sebagai ciphertext.
              </p>
            </article>
            <article className="feature-item">
              <span className="feature-index">03</span>
              <h3>Pantau dengan kode tiket</h3>
              <p>
                Kode tiket membuka status dan tanggapan investigator tanpa
                membuat akun pelapor.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="closing-cta">
        <div className="page-wrap closing-cta__inner">
          <div>
            <p className="eyebrow">Ruang aman untuk bersuara</p>
            <h2>Mulai laporan ketika siap.</h2>
            <p>Identitas tidak diminta dalam mode anonim penuh.</p>
          </div>
          <Link className="button button--primary" href="/lapor">
            Buat Laporan Anonim
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
      <footer className="site-footer">
        <div className="page-wrap site-footer__inner">
          <span>EthiGuard WBS</span>
          <span>Demonstrasi sistem pengaduan etika profesi</span>
        </div>
      </footer>
    </main>
    </>
  );
}
