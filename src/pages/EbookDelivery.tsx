import { useEffect, useState } from "react";
import { Link } from "../router";
import "../styles/observatory.css";
import "../styles/library.css";
import "../styles/ebook-delivery.css";

type Status = "email" | "checking" | "ready" | "downloading" | "error";

export function EbookDelivery() {
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("email");
  const [error, setError] = useState("");
  const [journal, setJournal] = useState(false);

  useEffect(() => {
    document.title = "Your Book — Unlimited Possibilities | Bhavé’s Lab";
    const emailToken = new URLSearchParams(window.location.hash.slice(1)).get("access");
    const sessionId = new URLSearchParams(window.location.search).get("session_id");

    // Keep the emailed entitlement out of the address bar.
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    if (emailToken && /^[A-Za-z0-9_.-]{30,1200}$/.test(emailToken)) {
      try { const part = emailToken.split(".")[0].replace(/-/g, "+").replace(/_/g, "/"); setJournal(JSON.parse(atob(part)).sku === "natural-resource-journal-en-v1"); } catch { /* server verifies entitlement */ }
      setToken(emailToken);
      setStatus("ready");
      return;
    }
    if (!sessionId || !/^cs_(?:live_|test_)?[A-Za-z0-9]+$/.test(sessionId)) return;

    setStatus("checking");
    const controller = new AbortController();
    let retry: ReturnType<typeof setTimeout>;
    let attempts = 0;

    async function checkPurchase() {
      try {
        const response = await fetch("/api/ebooks/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
          signal: controller.signal,
        });
        const receipt = response.ok ? await response.json() : null;
        if (controller.signal.aborted) return;
        if (receipt?.state === "ready" && typeof receipt.token === "string") {
          setJournal(receipt.edition === "journal");
          setToken(receipt.token);
          setStatus("ready");
          return;
        }
        if (receipt?.state === "processing" && ++attempts < 8) {
          retry = setTimeout(checkPurchase, 2000);
          return;
        }
      } catch {
        if (controller.signal.aborted) return;
      }
      setStatus("email");
    }

    void checkPurchase();
    return () => {
      controller.abort();
      clearTimeout(retry);
    };
  }, []);

  async function downloadBook(original = false) {
    if (!token || status === "downloading") return;
    setStatus("downloading");
    setError("");
    try {
      const response = await fetch("/api/ebooks/download" + (original ? "?format=original" : ""), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(typeof body.error === "string"
          ? body.error
          : "The download is currently unavailable.");
      }
      const pdf = await response.blob();
      if (pdf.type !== "application/pdf" || pdf.size < 1000) {
        throw new Error("The delivered file could not be verified.");
      }
      const url = URL.createObjectURL(pdf);
      const anchor = document.createElement("a");
      anchor.href = url;
      const filename = response.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1];
      anchor.download = filename || "Bhaves_Lab_Digital_Edition.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Download unavailable.");
      setStatus("error");
    }
  }

  return (
    <div className="observatory ebook-delivery-world">
      <a className="lab-skip" href="#delivery-main">Skip to book access</a>
      <header className="library-header">
        <Link to="/" className="lab-brand">BHAVÉ’S LAB</Link>
        <Link to="/library">The Library</Link>
      </header>
      <main id="delivery-main" className="ebook-delivery-main">
        <p className="lab-kicker">DIGITAL EDITION / PRIVATE ACCESS</p>
        <h1>{journal ? "I Am a Natural Resource" : "Your digital edition"}</h1>
        <p className="library-lede">{journal ? "A Journal of Formation" : "Bhavé’s Lab"}</p>
        {status === "checking" ? (
          <section className="ebook-delivery-panel" role="status">
            <h2>Confirming your purchase…</h2>
            <p>Your download will appear here once your purchase is verified.</p>
          </section>
        ) : status === "email" ? (
          <section className="ebook-delivery-panel" aria-label="Your receipt">
            <h2>Check your email.</h2>
            <p>Thank you for your purchase. Your private book link is sent to the email address used at checkout once payment is confirmed.</p>
            <p>The download link is valid for seven days from purchase. If you do not see the receipt, check your spam folder, then contact <a href="mailto:info@bhaveslab.com?subject=Book%20Receipt%20Assistance">info@bhaveslab.com</a>.</p>
          </section>
        ) : (
          <section className="ebook-delivery-panel" aria-label="Download your book">
            <h2>Your edition is ready.</h2>
            <p>Your private link can be used for seven days from purchase.</p>
            <button type="button" className="ebook-download-action" onClick={() => downloadBook(false)} disabled={status === "downloading"}>
              {status === "downloading" ? "Preparing your PDF…" : (journal ? "Download fillable journal" : "Download the PDF")}
            </button>
            {journal && <button type="button" className="ebook-download-action" onClick={() => downloadBook(true)} disabled={status === "downloading"}>Download original journal</button>}
            {error && <p role="alert" className="ebook-delivery-error">{error} If needed, contact <a href="mailto:info@bhaveslab.com?subject=Book%20Download%20Help">info@bhaveslab.com</a>.</p>}
          </section>
        )}
        <Link to="/library" className="library-back">Return to the Library ↑</Link>
      </main>
    </div>
  );
}
