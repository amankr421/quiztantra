import { Unzip, UnzipInflate } from "fflate";
const utf8 = () => new TextDecoder("utf-8", { fatal: true });
function docx(data: Uint8Array) {
  let entries = 0,
    found = false,
    done = false,
    bytes = 0,
    xml = "";
  const decoder = utf8();
  const zip = new Unzip((file) => {
    if (++entries > 500 || /vbaProject\.bin$/i.test(file.name)) throw Error();
    if (file.name !== "word/document.xml") return;
    if (found || Number(file.originalSize) > 2000000) throw Error();
    found = true;
    file.ondata = (error, chunk, last) => {
      if (error || (bytes += chunk.length) > 2000000) throw Error();
      xml += decoder.decode(chunk, { stream: !last });
      done = last;
    };
    file.start();
  });
  zip.register(UnzipInflate);
  for (let offset = 0; offset < data.length; offset += 2048)
    zip.push(
      data.subarray(offset, offset + 2048),
      offset + 2048 >= data.length,
    );
  if (!done || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error();
  const dom = new DOMParser().parseFromString(xml, "application/xml");
  if (
    dom.querySelector("parsererror") ||
    dom.documentElement.localName !== "document"
  )
    throw Error();
  return Array.from(dom.getElementsByTagNameNS("*", "p"), (p) =>
    Array.from(p.getElementsByTagNameNS("*", "t"), (t) => t.textContent).join(
      "",
    ),
  ).join("\n");
}
async function pdf(data: Uint8Array) {
  const lib = await import("pdfjs-dist");
  lib.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const task = lib.getDocument({
    data,
    disableFontFace: true,
    useWasm: false,
    stopAtErrors: true,
    disableAutoFetch: true,
    disableStream: true,
    verbosity: 0,
  });
  let timer: number | undefined;
  try {
    return await Promise.race([
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(Error()), 15000);
      }),
      (async () => {
        const doc = await task.promise;
        if (doc.numPages > 60) throw Error();
        let text = "";
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const result = await page.getTextContent();
          const passage = result.items
            .map((x) => ("str" in x ? x.str : ""))
            .join(" ")
            .trim();
          if (passage) text += "[Page " + i + "] " + passage + "\n";
          page.cleanup();
          if (text.length > 24000) throw Error();
        }
        return text;
      })(),
    ]);
  } finally {
    clearTimeout(timer);
    await task.destroy();
  }
}
export async function extract(file: File) {
  if (file.size > 5 * 1024 * 1024 || !file.size)
    throw Error("Choose a non-empty file up to 5 MB.");
  try {
    const data = new Uint8Array(await file.arrayBuffer()),
      ext = file.name.split(".").pop()?.toLowerCase();
    const raw =
      ext === "txt"
        ? utf8().decode(data)
        : ext === "docx"
          ? docx(data)
          : ext === "pdf"
            ? await pdf(data)
            : "";
    const text = raw.trim();
    if (
      !text ||
      text.length > 24000 ||
      /[\u0000-\u0008\u000e-\u001f]/.test(text)
    )
      throw Error();
    return text;
  } catch {
    throw Error(
      "Use a readable PDF (up to 60 pages), DOCX or UTF-8 TXT with up to 24,000 characters. Try pasting an excerpt for scans, protected or large files.",
    );
  }
}
