import { Link } from "../router";
import "../styles/observatory.css";
import "../styles/library.css";

import { useEffect, useRef, useState } from "react";

export function Library() {
  const [checkoutAvailable, setCheckoutAvailable] = useState(false);

  const [journalAvailable, setJournalAvailable] = useState(false);
  const [teeAvailable, setTeeAvailable] = useState(false);
  const [size, setSize] = useState("");
  const [acceptPreorder, setAcceptPreorder] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<string | null>(null);
  useEffect(() => {
    document.title = "The Collection | Bhavé’s Lab";
    const controller = new AbortController();
    fetch("/api/ebooks/catalog", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((catalog) => {
        setCheckoutAvailable(catalog?.checkoutAvailable === true);
      })
      .catch(() => {});
    fetch("/api/ebooks/journal", {signal: controller.signal})
      .then(response => response.ok ? response.json() : null)
      .then(catalog => setJournalAvailable(catalog?.checkoutAvailable === true)).catch(() => {});
    fetch("/api/shop/tee",{signal:controller.signal}).then(r=>r.ok?r.json():null).then(data=>setTeeAvailable(data?.checkoutAvailable===true)).catch(()=>{});
    return () => controller.abort();
  }, []);

  async function buyDigital(product: "book" | "journal" | "tee") {
    setBusy(true); setError("");
    try {
      request.current = crypto.randomUUID();
      const response = await fetch(product === "book" ? "/api/ebooks/checkout" : product === "journal" ? "/api/ebooks/journal" : "/api/shop/tee", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({requestId: request.current,...(product==="tee"?{size,acceptPreorder}:{})})});
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string" || new URL(data.url).origin !== "https://checkout.stripe.com") throw new Error();
      window.location.assign(data.url);
    } catch { setError("Checkout is temporarily unavailable."); setBusy(false); }
  }

  return (
    <div className="observatory library-world">
      <a className="lab-skip" href="#library-main">Skip to the collection</a>
      <header className="library-header">
        <Link to="/" className="lab-brand">BHAVÉ’S LAB</Link>
        <Link to="/sessions">Possibility Sessions</Link>
      </header>
      <main id="library-main" className="library-main library-single">
        <h1>I Am a <em>Natural Resource</em></h1>
        <p className="library-lede">Observe what is here. Explore what is possible. Resources for the life already in motion.</p>
        <p role="status">{error}</p>
        {new URLSearchParams(window.location.search).get("tee")==="return" && <p role="status">Thank you for visiting checkout. Check your email for payment confirmation and order details.</p>}
        <section className="library-shelf education-shelf" aria-labelledby="education-heading">
          <div className="library-shelf-heading">
            <p className="library-volume">RESOURCE CENTER</p>
            <h2 id="education-heading">Education</h2>
          </div>
          <p className="library-lede">Explore four areas of everyday life through observation and small practical experiments.</p>
          <div className="education-grid">
            <article className="education-entry">
              <h3>Awareness &amp; Choices</h3>
              <p>Notice how you feel, separate what happened from what you assumed, and explore another choice in an everyday situation.</p>
              <a className="library-back" href="/first-observation">The First Observation — free guide</a>
              <p className="library-availability">Full course: In development</p>
            </article>
            <article className="education-entry">
              <h3>Meditation &amp; Daily Practice</h3>
              <p>Notice how your body feels before and after a short pause, and find a simple practice you can repeat each day.</p>
              <a className="library-back" href="/academy#meditation">A quiet moment — free written practice</a>
              <p className="library-availability">Full curriculum: In development</p>
            </article>
            <article className="education-entry">
              <h3>Expression &amp; Relationships</h3>
              <p>Separate what you know from what you assume, find your own words, and notice what happens when you communicate.</p>
              <p className="library-availability">In development</p>
            </article>
            <article className="education-entry">
              <h3>Working with SI, Money &amp; Lifestyle</h3>
              <p>Use SI to identify what you already have, shape one idea into a small offer, and track actual costs, responses, and results.</p>
              <a className="library-back" href="/academy#si">Bring one task — free written practice</a>
              <p className="library-availability">Money and lifestyle curriculum: In development</p>
            </article>
          </div>
        </section>
        <section className="library-shelf" aria-label="Bhavé’s Lab collection">
          <div className="library-grid">
            <article className="library-book">
              <img
                className="library-book-art library-book-cover"
                src="/observatory/unlimited-possibilities-final-cover.webp"
                alt="Unlimited Possibilities book cover with glass doors reflecting different scenes."
                width="480"
                height="720"
              />
              <div className="library-book-copy">
                <p className="library-volume">DIGITAL PDF · 17 PAGES</p>
                <h2>Unlimited Possibilities</h2>
                <p className="library-subtitle">The Pattern of Choice</p>
                <p>When you look back at the choices you’ve made, what keeps repeating?</p>
                <p>A self-directed guide to studying yourself, recognizing your natural rhythm,
                  and bringing what you know about yourself into everyday decisions.
                  Includes a worked example and a reflection worksheet.</p>
                <p className="library-price">$10.00 <span>USD · one-time purchase</span></p>
                {checkoutAvailable ? (
                  <>
                    <button className="lab-button" onClick={() => buyDigital("book")} disabled={busy}>Buy the PDF</button>
                    <p className="library-availability">Download here after checkout. We’ll also email you a private link.</p>
                  </>
                ) : (
                  <p className="library-availability">Online ordering is being prepared.</p>
                )}
              </div>
            </article>
            <article className="library-book">
              <CollectionArt kind="journal" />
              <div className="library-book-copy">
                <p className="library-volume">DIGITAL JOURNAL · 40 PAGES</p>
                <h2>I Am a Natural Resource</h2>
                <p className="library-subtitle">A Journal of Formation — Living Laboratory Edition</p>
                <p>A 30-day guided practice of meditation, inquiry and personal observation. Explore the seed already within you and the conditions you are creating.</p>
                <p>Includes the original black-and-teal PDF and fillable edition. Digital product, not a physical journal.</p>
                <p className="library-price">$15.00 <span>USD · one-time purchase</span></p>
                {journalAvailable ? <button className="lab-button" onClick={() => buyDigital("journal")} disabled={busy}>{busy ? "Opening checkout…" : "Begin your journal"}</button> : <p className="library-availability">Online ordering is being prepared.</p>}
                
              </div>
            </article>
            <article className="library-book">
              <CollectionArt kind="tee" />
              <div className="library-book-copy">
                <p className="library-volume">WEARABLE EXPRESSION</p>
                <h2>I Am a Natural Resource Tee</h2>
                <p>Observe. Nourish. Form. Express. The crystalline seed and meditating figure bring the Science of Formation into everyday life.</p>
                <p className="library-price">$25.00 <span>USD · physical apparel</span></p>
                <p>US shipping included. Orders ship from available stock; otherwise your order is a paid preorder. We will confirm availability and dispatch timing by email. You may cancel for a refund before shipment by contacting info@bhaveslab.com.</p>
                {teeAvailable ? <div className="tee-order-options">
                  <label htmlFor="tee-size">Select size</label>
                  <select id="tee-size" value={size} onChange={e=>setSize(e.target.value)} disabled={busy}>
                    <option value="">Choose a size</option>
                    {["S","M","L","XL","2XL","3XL"].map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                  <label className="tee-order-consent"><input type="checkbox" checked={acceptPreorder} onChange={e=>setAcceptPreorder(e.target.checked)} disabled={busy}/> I understand my order may be a paid preorder.</label>
                  <button className="lab-button" disabled={busy || !size || !acceptPreorder} onClick={()=>buyDigital("tee")}>Order the tee — $25</button>
                  <p role="status">{error}</p>
                </div> : <p className="library-availability">Online checkout temporarily unavailable.</p>}
                <p><a className="library-back" href="mailto:info@bhaveslab.com?subject=Natural%20Resource%20Tee%20Inquiry">Questions or international shipping inquiries</a></p>
              </div>
            </article>
            <article className="library-book">
              <CollectionArt kind="workshop" />
              <div className="library-book-copy"><p className="library-volume">IN-PERSON MASTER WORKSHOP · 3 HOURS</p><h2>I Am a Natural Resource</h2><p>Explore the science of formation through the Living Seed, gemstone formation, guided meditation, inquiry, sharing and personal alignment. Facilitated by Bhavé.</p><p className="library-availability">Price TBA · Dates to be announced.</p><a className="lab-button" href="mailto:info@bhaveslab.com?subject=Natural%20Resource%20Workshop%20Inquiry">Inquire about the workshop</a><p><a className="library-back" href="mailto:info@bhaveslab.com?subject=Speaking%20Engagement%20Inquiry">Speaking engagement inquiries</a></p></div>
            </article>
          </div>
        </section>
        <p><a className="library-back" href="/first-observation">The First Observation — free guide</a></p>
        <p className="library-closing"><em>Life is already in motion.</em></p>
        <Link to="/" className="library-back">Return to the Observatory ↑</Link>
      </main>
    </div>
  );
}

function CollectionArt({kind}: {kind: "journal" | "tee" | "workshop"}) {
 const [missing,setMissing]=useState(false);
 const title=kind==="journal" ? "A JOURNAL OF FORMATION" : kind==="tee" ? "WEARABLE EXPRESSION" : "THE SCIENCE OF FORMATION";
 return missing ? <div className="library-book-art" aria-label={title}><span>BHAVÉ’S LAB</span><span className="library-art-mark" aria-hidden="true">◇</span><strong>I Am a Natural Resource</strong><small>{title}</small></div> : <img className="library-book-art library-book-cover" src={`/collection/natural-resource-${kind}.webp`} alt={kind === "workshop" ? "Meditating stone figure and luminous crystalline seed in a teal cave" : title} width="480" height="720" onError={()=>setMissing(true)} />;
}
