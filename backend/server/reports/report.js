const PDF = require("pdfkit");
const { PassThrough } = require("node:stream");
const { finished } = require("node:stream/promises");
const restaurant = require("../../config/restaurant");

async function renderReport(month, visits, out) {
  const doc = new PDF({ size: "A4", margin: 40 });
  const done = finished(out);
  doc.pipe(out);

  const rows = visits
    .filter((v) => typeof v.end === "string" && v.end.startsWith(month))
    .reverse();
  const sum = (list, method) =>
    list.reduce(
      (acc, v) =>
        acc +
        (v.payment && (!method || v.payment.method === method) ? v.total : 0),
      0,
    );

  let y = 0;
  let page = 0;

  function heading() {
    doc
      .font("Helvetica-Bold")
      .fontSize(20)
      .fillColor("#a2381b")
      .text(restaurant.name + "    /    " + month, 40, 38);
    doc
      .font("Helvetica")
      .fontSize(10)
      .text(
        "Monthly statement    |    INR    |    Closed bills by settlement date (IST)                         Page " +
          ++page,
        40,
        68,
      );
    y = 98;
  }

  heading();

  function line(cells, bold = false) {
    if (y > 768) {
      doc.addPage();
      heading();
    }
    if (bold) doc.rect(38, y - 4, 520, 18).fill("#f9e6cc");
    doc
      .font(bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(10)
      .fillColor("#392318");
    cells.forEach((cell, i) =>
      doc.text(String(cell), 45 + i * 85, y, { lineBreak: false }),
    );
    y += 19;
  }

  line(["Daily sales", "Bills", "Cash", "UPI", "Other", "Collected"], true);

  function totals(day, list, bold) {
    line(
      [
        day,
        list.length,
        ...["Cash", "UPI", "Other", null].map((m) => sum(list, m)),
      ],
      bold,
    );
  }

  for (const day of [...new Set(rows.map((v) => v.end.slice(0, 10)))].sort()) {
    totals(
      day,
      rows.filter((v) => v.end.startsWith(day)),
    );
  }

  totals("Total", rows, true);
  line([
    "Billed",
    rows.reduce((acc, v) => acc + v.total, 0),
    "Unpaid",
    rows.filter((v) => !v.payment).reduce((acc, v) => acc + v.total, 0),
  ]);

  y += 10;

  function labels() {
    line(
      ["Bill / visit", "Table", "Closed", "Billed", "Method", "Received"],
      true,
    );
  }

  // Ensure the visit table header and at least its first row stay on the same page.
  if (rows.length > 0 && y > 749) {
    doc.addPage();
    heading();
  }
  labels();

  for (const v of rows.sort((a, b) => a.end.localeCompare(b.end))) {
    if (y > 768) labels();
    line([
      "#" + v.id,
      v.table,
      v.end.slice(5, 16),
      v.total,
      v.payment?.method || "Unpaid",
      v.payment?.amount || 0,
    ]);
  }

  doc.end();
  await done;
}

async function renderReportBuffer(month, visits) {
  const out = new PassThrough();
  const chunks = [];
  out.on("data", (chunk) => chunks.push(chunk));
  await renderReport(month, visits, out);
  return Buffer.concat(chunks);
}

renderReport.toBuffer = renderReportBuffer;

module.exports = renderReport;
