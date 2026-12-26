"use client";
import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "./ui/button";
import { isMock, processPaper, uploadPaper } from "@/lib/api";
const MAX = 20 * 1024 * 1024;
export function UploadZone() {
  const [file, setFile] = useState<File | null>(null), [error, setError] = useState(""), [progress, setProgress] = useState(0), [drag, setDrag] = useState(false);
  const [status, setStatus] = useState<"idle" | "uploading" | "success" | "error">("idle"), [fail, setFail] = useState(false), [scanned, setScanned] = useState(false), [note, setNote] = useState("");
  const run = useRef(0);
  const reset = () => { run.current++; setNote(""); setFile(null); setProgress(0); setError(""); setStatus("idle"); };
  async function pick(f?: File) {
    if (!f) return;
    reset();
    if (!f.name.toLowerCase().endsWith(".pdf") || (await f.slice(0, 5).text()) !== "%PDF-") return setError("That file is not a valid PDF. Choose a .pdf file.");
    if (f.size > MAX) return setError("That PDF is over 20 MB. Choose a smaller file.");
    setFile(f);
  }
  async function upload() {
    if (!file) return;
    const id = ++run.current;
    setStatus("uploading"); setError(""); setProgress(0);
    try { const paper = await uploadPaper(file, (p) => id === run.current && setProgress(p), fail); if (id === run.current) { const noText = paper?.processing_status === "no_text"; setScanned(noText); setStatus("success"); if (paper && !noText) { setNote("Indexing for chat…"); processPaper(paper.id).then(() => id === run.current && setNote("Ready for chat."), (e: Error) => id === run.current && setNote(`Indexing will retry when you ask a question. ${e.message}`)); } } }
    catch (e) { if (id === run.current) { setStatus("error"); setError((e as Error).message); } }
  }
  return <div className="max-w-2xl space-y-4">
    <label onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void pick(e.dataTransfer.files[0]); }}
      className={`glass grid cursor-pointer justify-items-center gap-2 rounded-xl !border-dashed p-12 text-center focus-within:outline-2 ${drag ? "!border-champagne" : ""}`}>
      <UploadCloud aria-hidden size={36} /><span className="font-serif text-xl">Drop a PDF here or browse</span><span className="text-sm text-silver">One PDF, up to 20 MB</span>
      <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
    </label>
    {error && <p role="alert" className="rounded-lg border border-red-300/50 p-3 text-red-200">{error}</p>}
    {file && <div className="glass rounded-xl p-5">
      <p className="break-all font-semibold">{file.name}</p><p className="text-sm text-silver">{(file.size / 1048576).toFixed(2)} MB</p>
      <progress value={progress} max={100} aria-label="Upload progress" className="my-3 h-2 w-full accent-taupe" />
      <p role="status" className="mb-3 text-sm">{status === "success" ? (isMock ? "Success (demo). The file stayed on your device and was not analysed." : scanned ? "Uploaded, but no text was found. This looks like a scanned PDF." : `Upload complete. ${note}`) : status === "error" ? "Upload failed." : `${isMock ? "Demo progress" : "Progress"}: ${progress}%`}</p>
      {isMock && <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={fail} disabled={status === "uploading"} onChange={(e) => setFail(e.target.checked)} />Simulate a failed upload</label>}
      <div className="flex flex-wrap gap-3">{status === "success" ? <Link href="/dashboard" className={buttonVariants()}>Back to dashboard</Link> : <Button onClick={upload} disabled={status === "uploading"}>{status === "error" ? "Retry upload" : status === "uploading" ? "Uploading…" : "Upload"}</Button>}<Button variant="ghost" onClick={reset}>{status === "uploading" ? "Cancel" : "Remove file"}</Button></div>
    </div>}
  </div>;
}
