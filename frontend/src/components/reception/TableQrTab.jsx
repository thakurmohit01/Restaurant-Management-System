import { apiUrl } from "../../api/client";

export function TableQrTab({ cfg, tables }) {
  const slug =
    String(cfg.name || "table")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "table";

  return (
    <>
      <button onClick={() => window.print()}>Print cards</button>
      <div className="grid">
        {tables.map((t) => (
          <div className="tile qr" key={t}>
            <strong>
              {cfg.name} · Table {t}
            </strong>
            <img alt={"Table " + t} src={apiUrl("staff/qr/" + t)} />
            <a href={"/t/" + t}>Scan to order</a>
            <a
              className="button light qr-download"
              href={apiUrl(`staff/qr/${t}?download=1`)}
              download={`${slug}-table-${t}-qr.png`}
            >
              Download QR
            </a>
          </div>
        ))}
      </div>
    </>
  );
}
