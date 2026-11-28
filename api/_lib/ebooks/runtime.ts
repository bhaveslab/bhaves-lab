import Stripe from "stripe";
import { createHash } from "node:crypto";
import { Resend } from "resend";
import { get } from "@vercel/blob";
import { EBOOKS, EbookError, JOURNAL_ORIGINAL, type Edition } from "./catalog.js";
import type { EbookPorts } from "./service.js";
export function ports(env: NodeJS.ProcessEnv = process.env): EbookPorts {
  if (!env.STRIPE_SECRET_KEY)
    throw new EbookError(503, "Purchasing is being prepared.");
  const stripe = new Stripe(env.STRIPE_SECRET_KEY.trim());
  return {
    stripe,
    async readAsset(edition: Edition) {
      const buffer = await readPrivateAsset(EBOOKS[edition].path, env);
      if (edition === "journal") await readJournalOriginal(env);
      return buffer;
    },
    async sendReceipt(data) {
      if (!env.RESEND_API_KEY || !env.EBOOK_RECEIPT_FROM)
        throw new EbookError(503, "Receipt delivery is pending.");
      const { error } = await new Resend(env.RESEND_API_KEY).emails.send(
        {
          from: env.EBOOK_RECEIPT_FROM,
          to: data.to,
          subject: data.subject,
          text: data.text,
        },
        { idempotencyKey: data.idempotencyKey },
      );
      if (error) throw new EbookError(503, "Receipt delivery is pending.");
    },
  };
}

async function readPrivateAsset(path: string, env: NodeJS.ProcessEnv) {
  if (!env.EBOOK_BLOB_READ_WRITE_TOKEN && !(env.BLOB_STORE_ID && env.VERCEL_ENV))
    throw new EbookError(503, "Digital delivery is being prepared.");
  const result = await get(path, {
    access: "private",
    token: env.EBOOK_BLOB_READ_WRITE_TOKEN,
    storeId: env.BLOB_STORE_ID,
    oidcToken: env.VERCEL_OIDC_TOKEN,
    useCache: false,
  });
  if (!result || result.statusCode !== 200 || !result.stream)
    throw new EbookError(503, "The edition is temporarily unavailable.");
  return Buffer.from(await new Response(result.stream).arrayBuffer());
}
export async function readJournalOriginal(env: NodeJS.ProcessEnv = process.env) {
  const buffer = await readPrivateAsset(JOURNAL_ORIGINAL.path, env);
  if (buffer.length !== JOURNAL_ORIGINAL.bytes || buffer.subarray(0,5).toString() !== "%PDF-" ||
      createHash("sha256").update(buffer).digest("hex") !== JOURNAL_ORIGINAL.sha256)
    throw new EbookError(503, "The journal is temporarily unavailable.");
  return buffer;
}
