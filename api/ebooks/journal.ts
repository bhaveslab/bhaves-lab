import type { VercelRequest, VercelResponse } from "@vercel/node";
import { EbookError } from "../_lib/ebooks/catalog.js";
import { secure, fail, sameOrigin } from "../_lib/ebooks/http.js";
import { ports } from "../_lib/ebooks/runtime.js";
import { assertMode, configurationReady, startCheckout, validatePrice, verifiedAsset } from "../_lib/ebooks/service.js";
import { newSeed, receiptSeed, RECEIPT_COOKIE, TOKEN_TTL, jsonBody } from "../_lib/ebooks/security.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  secure(res);
  const env = process.env;
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({error:"Method not allowed."});
  try {
    if (env.NATURAL_RESOURCE_JOURNAL_APPROVED !== "true" || !configurationReady(env))
      throw new EbookError(503,"Journal purchasing is being prepared.");
    assertMode(env);
    const dependencies = ports(env);
    if (req.method === "GET") {
      await Promise.all([validatePrice("journal", dependencies, env), verifiedAsset("journal", dependencies)]);
      return res.json({checkoutAvailable: true});
    }
    sameOrigin(req, env);
    const body = jsonBody(req.body);
    const requestId = body.requestId;
    if (typeof requestId !== "string" || !/^[a-zA-Z0-9-]{16,64}$/.test(requestId))
      throw new EbookError(400,"Invalid request.");
    const seed = receiptSeed(req.headers.cookie) ?? newSeed();
    const url = await startCheckout("journal", seed, requestId, dependencies, env);
    res.setHeader("Set-Cookie", `${RECEIPT_COOKIE}=${seed}; Path=/; Max-Age=${TOKEN_TTL}; Secure; HttpOnly; SameSite=Lax`);
    return res.json({url});
  } catch (error) {
    if (req.method === "GET") return res.json({checkoutAvailable: false});
    return fail(res,error);
  }
}
