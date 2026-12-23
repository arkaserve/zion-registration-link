/** Stop text typed by registrants from running as a spreadsheet formula. */
const safe = (value: unknown) => String(value).replace(/^(?=[=@]|[+-](?![\d\s()-]*$))/, "'");

export function toCsv(rows: unknown[][]): string {
  return rows
    .map((row) => row.map((value) => `"${safe(value).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
}

/** Saves a file that opens in Excel. The leading mark makes Excel read Telugu correctly. */
export function downloadCsv(filename: string, rows: unknown[][]) {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
