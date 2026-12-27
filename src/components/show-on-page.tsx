"use client";
import { useEffect, useRef, useState } from "react";
import { isMock, pageImage } from "@/lib/api";
export function ShowOnPage({ paperId, page, quote, label }: { paperId: string; page: number; quote: string; label?: string }) {
  const [url, setUrl] = useState(""), [status, setStatus] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => { if (url) dialog.current?.showModal(); }, [url]);
  if (isMock) return null;
  async function open() {
    setStatus("Opening page…");
    try { setUrl(URL.createObjectURL(await pageImage(paperId, page, quote, label))); setStatus(""); }
    catch (e) { setStatus((e as Error).message); }
  }
  return <><button type="button" className="mt-2 block text-sm underline" onClick={open}>Show on page {page}</button>
    {status && <p role="status" className="text-sm">{status}</p>}
    {url && <dialog ref={dialog} onClose={() => setUrl("")} aria-label={`Page ${page} of the PDF`} className="m-auto max-h-[92vh] w-[min(56rem,95vw)] rounded-xl bg-charcoal p-3 text-champagne backdrop:bg-black/70">
      <form method="dialog" className="sticky top-0 mb-2 text-right"><button className="rounded-lg bg-mist px-4 py-2 text-sm font-semibold text-espresso">Close</button></form>
      {/* eslint-disable-next-line @next/next/no-img-element -- authenticated blob URL */}
      <img src={url} alt={`Page ${page} with the cited text highlighted`} className="w-full" />
    </dialog>}</>;
}
