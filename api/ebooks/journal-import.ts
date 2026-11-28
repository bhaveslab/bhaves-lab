import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash, timingSafeEqual } from "node:crypto";
import { put, get } from "@vercel/blob";
import { EBOOKS, JOURNAL_ORIGINAL } from "../_lib/ebooks/catalog.js";
export const config = { api: { bodyParser: false } };
const expectedTokenHash=Buffer.from("7a1b5ca9fd982db3a9cd2b5040ca2c1762b3a2a5738ec49116628e3be600155b","hex");
export default async function handler(req: VercelRequest,res: VercelResponse) {
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="POST" || process.env.VERCEL_ENV!=="production") return res.status(404).end();
  const auth=req.headers.authorization;
  if(typeof auth!=="string" || !auth.startsWith("Bearer ") || !timingSafeEqual(createHash("sha256").update(auth.slice(7)).digest(),expectedTokenHash)) return res.status(404).end();
  const item=req.query.edition==="original"?JOURNAL_ORIGINAL:req.query.edition==="fillable"?EBOOKS.journal:null;
  if(!item)return res.status(400).json({error:"Invalid edition"});
  try {
    let size=0;const chunks:Buffer[]=[];
    for await(const c of req) {const b=Buffer.isBuffer(c)?c:Buffer.from(c);size+=b.length;if(size>item.bytes)return res.status(413).end();chunks.push(b);}
    const data=Buffer.concat(chunks);
    if(data.length!==item.bytes || data.subarray(0,5).toString()!=="%PDF-" || createHash("sha256").update(data).digest("hex")!==item.sha256)return res.status(400).json({error:"Asset integrity failure"});
    const opts={access:"private" as const,token:process.env.EBOOK_BLOB_READ_WRITE_TOKEN,storeId:process.env.BLOB_STORE_ID,oidcToken:process.env.VERCEL_OIDC_TOKEN};
    let existing=await get(item.path,{...opts,useCache:false});
    if(!existing) {
      await put(item.path,data,{...opts,addRandomSuffix:false,allowOverwrite:false,contentType:"application/pdf"});
      existing=await get(item.path,{...opts,useCache:false});
    }
    if(!existing || existing.statusCode!==200 || !existing.stream)throw Error("Readback unavailable");
    const verified=Buffer.from(await new Response(existing.stream).arrayBuffer());
    if(verified.length!==item.bytes || createHash("sha256").update(verified).digest("hex")!==item.sha256)throw Error("Readback failed");
    return res.json({verified:true,bytes:verified.length,sha256:item.sha256});
  }catch(e){console.error("Journal import failed",e instanceof Error?e.name:"unknown");return res.status(503).json({error:"Private storage import failed"});}
}
