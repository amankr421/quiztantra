import Papa from "papaparse";
export function download(name: string, rows: Record<string, unknown>[]) {
  const csv = Papa.unparse(rows, {
    escapeFormulae: /^[\s\u0000-\u001f]*[=+@\-\t\r]/,
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
