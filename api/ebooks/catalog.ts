import type { VercelRequest, VercelResponse } from "@vercel/node";
import { UNLIMITED_PAYMENT_LINK } from "../_lib/ebooks/catalog.js";
import { secure } from "../_lib/ebooks/http.js";
import { ports } from "../_lib/ebooks/runtime.js";
import { safeOrigin } from "../_lib/ebooks/security.js";
import { assertMode, configurationReady, validatePrice, verifiedAsset } from "../_lib/ebooks/service.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  secure(res);
  if (req.method !== "GET")
    return res.status(405).json({ error: "Method not allowed." });

  const env = process.env;
  if (env.VERCEL_ENV !== "production" || !configurationReady(env))
    return res.json({ checkoutAvailable: false, readiness: "disabled" });

  try {
    if (!assertMode(env)) return res.json({ checkoutAvailable: false, readiness: "disabled" });
    safeOrigin(env);
    const dependencies = ports(env);
    await Promise.all([
      validatePrice("unlimited", dependencies, env),
      verifiedAsset("unlimited", dependencies),
    ]);

    // Dynamic Checkout uses the verified price and private asset; keep the old
    // payment-link URL only for older callers, never as a readiness dependency.
    return res.json({
      checkoutAvailable: true,
      readiness: "ready",
      checkoutUrl: UNLIMITED_PAYMENT_LINK.url,
    });
  } catch (error) {
    console.error("Ebook catalog readiness check failed", error instanceof Error ? error.name : "unknown");
    return res.json({ checkoutAvailable: false, readiness: "verification_failed" });
  }
}
