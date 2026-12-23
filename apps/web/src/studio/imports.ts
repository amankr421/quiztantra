import Papa from "papaparse";
import { Unzip, UnzipInflate, zipSync, strToU8, strFromU8 } from "fflate";
import {
  blankQuestion,
  question,
  issue,
  type Question,
} from "../../../../packages/validation/studio";
export const columns = [
  "type",
  "title",
  "options",
  "answers",
  "explanation",
  "marks",
  "difficulty",
  "tags",
  "source",
  "math",
  "code",
];
const demo = [
  "single",
  "Which value equals 3 squared?",
  "3|6|9",
  "9",
  "Multiplying 3 by itself gives 9.",
  "1",
  "Easy",
  "powers",
  "",
  "3^2",
  "",
];
export const sample =
  "Which value equals 3 squared?\nA. 3\nB. 6\nC. 9\nAnswer: C\nExplanation: Multiplying 3 by itself gives 9.";
export const csv = Papa.unparse([columns, demo]);
export const json = JSON.stringify([fromCells(demo)], null, 2);
function fromCells(cells: string[]) {
  const row = Object.fromEntries(columns.map((k, i) => [k, cells[i] ?? ""]));
  return {
    ...row,
    options: row.options ? row.options.split("|") : [],
    answers: row.answers?.split("|") ?? [],
    marks: Number(row.marks),
  };
}
export function template() {
  const ns = "http://schemas.openxmlformats.org/",
    ss = ns + "spreadsheetml/2006/main",
    rel = ns + "officeDocument/2006/relationships";
  const relationships = (type: string, path: string) =>
    '<Relationships xmlns="' +
    ns +
    'package/2006/relationships"><Relationship Id="rId1" Type="' +
    rel +
    "/" +
    type +
    '" Target="' +
    path +
    '"/></Relationships>';
  return zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="' +
        ns +
        'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(relationships("officeDocument", "xl/workbook.xml")),
    "xl/workbook.xml": strToU8(
      '<workbook xmlns="' +
        ss +
        '" xmlns:r="' +
        rel +
        '"><sheets><sheet name="Questions" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      relationships("worksheet", "worksheets/sheet1.xml"),
    ),
    "xl/worksheets/sheet1.xml": strToU8(
      '<worksheet xmlns="' +
        ss +
        '"><sheetData>' +
        [columns, demo]
          .map(
            (row, i) =>
              '<row r="' +
              (i + 1) +
              '">' +
              row
                .map(
                  (v, n) =>
                    '<c r="' +
                    String.fromCharCode(65 + n) +
                    (i + 1) +
                    '" t="inlineStr"><is><t>' +
                    v +
                    "</t></is></c>",
                )
                .join("") +
              "</row>",
          )
          .join("") +
        "</sheetData></worksheet>",
    ),
  });
}
function excel(bytes: Uint8Array) {
  const files = new Map<string, Document>();
  let total = 0,
    count = 0;
  const zip = new Unzip((file) => {
    if (++count > 100 || /vbaProject|externalLinks/i.test(file.name))
      throw Error("Use a small workbook without macros or external links.");
    if (!/^xl\/(sharedStrings|worksheets\/[^/]+)\.xml$/.test(file.name)) return;
    if (
      files.has(file.name) ||
      file.originalSize === undefined ||
      file.originalSize > 1500000
    )
      throw Error("Workbook is too large or streamed. Export CSV instead.");
    const chunks: Uint8Array[] = [];
    file.ondata = (err, data, final) => {
      if (err || (total += data.length) > 1500000)
        throw Error("Workbook expansion exceeds 1.5 MB.");
      chunks.push(data);
      if (final) {
        const source = strFromU8(
          new Uint8Array(chunks.flatMap((part) => Array.from(part))),
        );
        if (/<!DOCTYPE|<!ENTITY/i.test(source))
          throw Error("Unsupported XML declarations.");
        const xml = new DOMParser().parseFromString(source, "application/xml");
        if (xml.querySelector("parsererror,f"))
          throw Error("Use plain cell values without formulas.");
        files.set(file.name, xml);
      }
    };
    file.start();
  });
  zip.register(UnzipInflate);
  for (let offset = 0; offset < bytes.length; offset += 512)
    zip.push(
      bytes.subarray(offset, offset + 512),
      offset + 512 >= bytes.length,
    );
  const sheet = files.get("xl/worksheets/sheet1.xml");
  if (
    !sheet ||
    [...files.keys()].filter((x) => x.includes("worksheets")).length !== 1
  )
    throw Error("Use the single-sheet Excel template.");
  const strings = Array.from(
    files.get("xl/sharedStrings.xml")?.querySelectorAll("si") ?? [],
    (s) => s.textContent ?? "",
  );
  return Array.from(sheet.querySelectorAll("sheetData row"), (row) => {
    const result = columns.map(() => "");
    for (const cell of row.querySelectorAll("c")) {
      const ref = cell.getAttribute("r") || "";
      const type = cell.getAttribute("t");
      const v = cell.querySelector("v")?.textContent ?? "";
      const value =
        type === "s"
          ? strings[Number(v)]
          : type === "inlineStr"
            ? (cell.querySelector("is")?.textContent ?? "")
            : v;
      if (
        value === undefined ||
        type === "e" ||
        (!/^[A-K]\d+$/.test(ref) && value)
      )
        throw Error("Unexpected spreadsheet cell " + ref);
      if (value) result[ref.charCodeAt(0) - 65] = value;
    }
    return result;
  });
}
export function parseRows(
  format: string,
  input: string | Uint8Array,
  category: number,
): Question[] {
  const text = typeof input === "string" ? input.replace(/^\uFEFF/, "") : "";
  if (text.length > 500000) throw Error("Split the text into smaller batches.");
  let rows: unknown[];
  if (format === "json") rows = JSON.parse(text);
  else if (format === "txt") {
    rows = text
      .trim()
      .split(/\r?\n\s*\r?\n/)
      .map((block, i) => {
        const lines = block.split(/\r?\n/).map((l) => l.trim());
        const title = lines.shift(),
          explanation = lines.pop()?.match(/^Explanation:\s*(.+)$/i)?.[1],
          keys = lines
            .pop()
            ?.match(/^Answer:\s*([A-H](?:\s*,\s*[A-H])*)$/i)?.[1];
        if (
          !keys ||
          !explanation ||
          !lines.every((s, j) =>
            s.toUpperCase().startsWith(String.fromCharCode(65 + j) + "."),
          )
        )
          throw Error(
            "Question " + (i + 1) + " must follow the pasted example.",
          );
        const options = lines.map((s) => s.slice(2).trim()),
          answers = keys
            .toUpperCase()
            .split(",")
            .map((k) => options[k.trim().charCodeAt(0) - 65]);
        return {
          title,
          explanation,
          options,
          answers,
          type: answers.length > 1 ? "multiple" : "single",
        };
      });
  } else {
    let grid: string[][];
    if (format === "xlsx" && input instanceof Uint8Array) grid = excel(input);
    else if (format === "csv") {
      const parsed = Papa.parse<string[]>(text.replace(/\r\n?/g, "\n"), {
        delimiter: ",",
        skipEmptyLines: true,
      });
      if (parsed.errors.length)
        throw Error(
          parsed.errors
            .map((e) => "Row " + ((e.row ?? 0) + 1) + " " + e.message)
            .join(". "),
        );
      grid = parsed.data;
    } else throw Error("Use .csv, .xlsx, .json or .txt.");
    if (JSON.stringify(grid.shift()) !== JSON.stringify(columns))
      throw Error("Use the template column names in order.");
    rows = grid.map((r, i) => {
      if (r.length !== columns.length)
        throw Error("Check column count at row " + (i + 2));
      return fromCells(r);
    });
  }
  if (!Array.isArray(rows) || !rows.length || rows.length > 50)
    throw Error("Import 1–50 questions at a time.");
  const errors: string[] = [],
    valid: Question[] = [];
  rows.forEach((row, i) => {
    const parsed = question.safeParse(
      row && typeof row === "object" && !Array.isArray(row)
        ? { ...blankQuestion(category), ...row, category }
        : null,
    );
    if (!parsed.success)
      errors.push("Row " + (i + 1) + " · " + issue(parsed.error));
    else valid.push(parsed.data);
  });
  if (errors.length) throw Error(errors.join("\n"));
  if (new TextEncoder().encode(JSON.stringify(valid)).length > 250000)
    throw Error("Split this batch into smaller files.");
  return valid;
}
