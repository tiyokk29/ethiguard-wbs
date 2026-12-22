import Link from "next/link";

export function AdminTopbar({ name }: { name: string }) {
  return (
    <div className="admin-topbar">
      <div className="page-wrap admin-topbar__inner">
        <Link className="brand" href="/admin" aria-label="Dashboard EthiGuard">
          <span aria-hidden="true" className="brand__mark">E</span>
          <span translate="no">EthiGuard</span>
          <span className="brand__suffix" translate="no">INVESTIGATOR</span>
        </Link>
        <div className="admin-topbar__right">
          <span className="admin-identity">
            <span className="admin-avatar" aria-hidden="true">{name.slice(0, 1)}</span>
            {name}
          </span>
          <form action="/api/admin/logout" method="post">
            <button className="text-button" type="submit">Keluar</button>
          </form>
        </div>
      </div>
    </div>
  );
}
