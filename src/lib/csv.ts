// Text typed by the public reaches these files, so quotes are doubled and a
// value a spreadsheet would run as a formula is prefixed. Phone numbers and "-"
// stay as they are.
const cell = (value: unknown) => {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text) && !/^[+-]?[\d\s()-]*$/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

/** With a BOM, so that Excel reads Georgian letters. */
export const toCsv = (rows: unknown[][]) => "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\n");
