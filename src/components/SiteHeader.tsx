import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link aria-label="EthiGuard WBS, beranda" className="brand" href="/">
          <span aria-hidden="true" className="brand__mark">
            E
          </span>
          <span translate="no">EthiGuard</span>
          <span className="brand__suffix" translate="no">WBS</span>
        </Link>
        <nav aria-label="Navigasi utama" className="site-nav">
          <Link href="/lapor">Buat laporan</Link>
          <Link href="/lacak">Lacak tiket</Link>
          <Link className="site-nav__admin" href="/admin/login">
            Masuk admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
