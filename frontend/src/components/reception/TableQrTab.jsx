import { useState } from "react";
import { apiUrl, downloadFile } from "../../api/client";

export function TableQrTab({ cfg, tables }) {
  const [downloading, setDownloading] = useState(null);
  const [error, setError] = useState("");
  const slug =
    String(cfg.name || "table")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "table";

  async function handleDownload(t) {
    if (downloading !== null) return;
    setDownloading(t);
    setError("");
    try {
      await downloadFile(
        `staff/qr/${t}?download=1`,
        `${slug}-table-${t}-qr.png`,
      );
    } catch (e) {
      setError(e.message || "Could not download QR photo.");
    } finally {
      setDownloading(null);
    }
  }

  return (
    <>
      <button type="button" onClick={() => window.print()}>
        Print cards
      </button>
      {error && <p role="alert">{error}</p>}
      <div className="grid">
        {tables.map((t) => (
          <div className="tile qr" key={t}>
            <strong>
              {cfg.name} · Table {t}
            </strong>
            <img alt={"Table " + t} src={apiUrl("staff/qr/" + t)} />
            <a href={"/t/" + t}>Scan to order</a>
            <button
              type="button"
              className="light qr-download"
              disabled={downloading === t}
              onClick={() => handleDownload(t)}
            >
              {downloading === t ? "Downloading…" : "Download QR"}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
