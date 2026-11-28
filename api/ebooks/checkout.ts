import type { VercelRequest, VercelResponse } from "@vercel/node";
import { UNLIMITED_PAYMENT_LINK, EbookError } from "../_lib/ebooks/catalog.js";
import { secure, fail, sameOrigin } from "../_lib/ebooks/http.js";
import { digest, newSeed, RECEIPT_COOKIE, receiptSeed, TOKEN_TTL, jsonBody } from "../_lib/ebooks/security.js";
import { assertMode, configurationReady, startCheckout } from "../_lib/ebooks/service.js";
import { ports } from "../_lib/ebooks/runtime.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  secure(res);
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({error:"Method not allowed."});
  const env=process.env;
  if (env.VERCEL_ENV !== "production" || !configurationReady(env)) return res.status(503).json({error:"Checkout is currently unavailable."});
  try {
    assertMode(env);
    const seed=receiptSeed(req.headers.cookie) ?? newSeed();
    if (req.method === "POST") {
      sameOrigin(req,env);
      const body=jsonBody(req.body);
      if (typeof body.requestId !== "string" || !/^[a-zA-Z0-9-]{16,64}$/.test(body.requestId)) throw new EbookError(400,"Invalid request.");
      const url=await startCheckout("unlimited",seed,body.requestId,ports(env),env);
      res.setHeader("Set-Cookie", `${RECEIPT_COOKIE}=${seed}; Path=/; Max-Age=${TOKEN_TTL}; Secure; HttpOnly; SameSite=Lax`);
      return res.json({url});
    }
    // Maintain the legacy payment link route for existing direct links.
    const checkout=new URL(UNLIMITED_PAYMENT_LINK.url);
    checkout.searchParams.set("client_reference_id",digest(seed));
    res.setHeader("Set-Cookie", `${RECEIPT_COOKIE}=${seed}; Path=/; Max-Age=${TOKEN_TTL}; Secure; HttpOnly; SameSite=Lax`);
    return res.redirect(303,checkout.toString());
  } catch(error) { return fail(res,error); }
}
