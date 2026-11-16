export const downloadAdminCsv = (filename, columns, rows) => {
  const escapeValue = (value) => {
    let text = String(value ?? "");
    if (/^[=+\-@]/.test(text.trimStart())) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = [
    columns.map((column) => escapeValue(column.label)).join(","),
    ...rows.map((row) =>
      columns.map((column) => escapeValue(column.value(row))).join(",")
    ),
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
