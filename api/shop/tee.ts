import type { VercelRequest, VercelResponse } from "@vercel/node";
import { EbookError } from "../_lib/ebooks/catalog.js";
import { secure, fail, sameOrigin } from "../_lib/ebooks/http.js";
import { ports } from "../_lib/ebooks/runtime.js";
import { assertMode, configurationReady } from "../_lib/ebooks/service.js";
import { digest, newSeed, receiptSeed, RECEIPT_COOKIE, TOKEN_TTL, jsonBody, safeOrigin } from "../_lib/ebooks/security.js";

const SIZES = ["S","M","L","XL","2XL","3XL"];
export default async function handler(req: VercelRequest, res: VercelResponse) {
  secure(res);
  if(req.method!=="GET" && req.method!=="POST") return res.status(405).json({error:"Method not allowed."});
  const env=process.env;
  try {
    if(env.VERCEL_ENV!=="production" || !configurationReady(env) || !assertMode(env)) throw new EbookError(503,"Tee ordering is temporarily unavailable.");
    if(req.method==="GET") return res.json({checkoutAvailable:true,sizes:SIZES});
    sameOrigin(req,env);
    const body=jsonBody(req.body);
    const size=body.size,requestId=body.requestId;
    if(typeof size!=="string" || !SIZES.includes(size) || typeof requestId!=="string" || !/^[a-zA-Z0-9-]{16,64}$/.test(requestId) || body.acceptPreorder!==true) throw new EbookError(400,"Select a size and acknowledge order terms.");
    const seed=receiptSeed(req.headers.cookie)??newSeed();
    const origin=safeOrigin(env);
    const session=await ports(env).stripe.checkout.sessions.create({
      mode:"payment",
      line_items:[{price_data:{currency:"usd",unit_amount:2500,tax_behavior:"exclusive",product_data:{name:"I Am a Natural Resource — Black Tee ("+size+")",description:"In-stock orders and paid preorders, subject to availability. US shipping included.",tax_code:"txcd_30011000",images:[origin+"/collection/natural-resource-tee.webp"]}},quantity:1}],
      automatic_tax:{enabled:true},
      shipping_address_collection:{allowed_countries:["US"]},
      shipping_options:[{shipping_rate_data:{type:"fixed_amount",display_name:"US shipping included",fixed_amount:{amount:0,currency:"usd"}}}],
      custom_text:{submit:{message:"Paid order; stock availability and dispatch timing will be confirmed by email. If unavailable, your order is a preorder. You may cancel for a refund before shipment via info@bhaveslab.com."}},
      success_url:origin+"/library?tee=return",
      cancel_url:origin+"/library?cancelled=1",
      metadata:{application:"bhaves-lab",purchase_kind:"natural_resource_tee",tee_size:size,tee_order_terms:"stock_or_preorder_us_shipping_included_v1"},
      payment_intent_data:{metadata:{application:"bhaves-lab",purchase_kind:"natural_resource_tee",tee_size:size}}
    },{idempotencyKey:"tee:"+digest(seed+":"+size+":"+requestId)});
    if(!session.url || new URL(session.url).origin!=="https://checkout.stripe.com") throw new EbookError(502,"Checkout could not be opened.");
    res.setHeader("Set-Cookie",`${RECEIPT_COOKIE}=${seed}; Path=/; Max-Age=${TOKEN_TTL}; Secure; HttpOnly; SameSite=Lax`);
    return res.json({url:session.url});
  }catch(error){if(req.method==="GET")return res.json({checkoutAvailable:false}); console.error("Tee checkout failed",error instanceof Error?error.name:"unknown");return fail(res,error);}
}
