import { useState } from "react";
import { apiUrl } from "../../api/client";

export function ReportsTab({ today }) {
  const max = today.slice(0, 7);
  const [month, setMonth] = useState(max);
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
        onChange={(e) => setMonth(e.target.value)}
      />
      {month && month <= max && (
        <a className="button" href={apiUrl("staff/pdf/" + month)}>
          Download monthly PDF
        </a>
      )}
    </>
  );
}
