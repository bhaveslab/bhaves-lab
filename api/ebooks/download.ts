import type { VercelRequest, VercelResponse } from "@vercel/node";
import { download } from "../_lib/ebooks/service.js";
import { EBOOKS, EbookError, JOURNAL_ORIGINAL } from "../_lib/ebooks/catalog.js";
import { ports, readJournalOriginal } from "../_lib/ebooks/runtime.js";
import { secure, fail, bearer } from "../_lib/ebooks/http.js";
export default async function handler(req: VercelRequest, res: VercelResponse) {
  secure(res);
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed." });
  try {
    const token = bearer(req);
    const file = await download(token, ports(), process.env);
    const original = req.query.format === "original";
    if (original && file.edition !== "journal") throw new EbookError(403, "Journal purchase required.");
    const data = original ? await readJournalOriginal() : file.data;
    const filename = original ? JOURNAL_ORIGINAL.filename : EBOOKS[file.edition].filename;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`,
    );
    res.setHeader("Content-Length", data.length);
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("Content-Security-Policy", "sandbox; default-src 'none'");
    return res.status(200).send(data);
  } catch (error) {
    return fail(res, error);
  }
}
