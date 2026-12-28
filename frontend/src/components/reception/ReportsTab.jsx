import { useState } from "react";
import { downloadFile } from "../../api/client";

export function ReportsTab({ today }) {
  const max = today.slice(0, 7);
  const [month, setMonth] = useState(max);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleDownload() {
    if (!month || month > max || busy) return;
    setBusy(true);
    setError("");
    try {
      await downloadFile("staff/pdf/" + month, `${month}.pdf`);
    } catch (e) {
      setError(e.message || "Could not download PDF.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p>
        Completed months archive automatically. The current month includes bills
        closed so far.
      </p>
      <input
        aria-label="Report month"
        type="month"
        max={max}
        value={month}
        onChange={(e) => {
          setMonth(e.target.value);
          setError("");
        }}
      />
      {month && month <= max && (
        <button type="button" disabled={busy} onClick={handleDownload}>
          {busy ? "Preparing PDF…" : "Download monthly PDF"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
