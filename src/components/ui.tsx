"use client";
import { useState } from "react";
import { Button } from "./ui/button";
import { twMerge } from "tailwind-merge";
import { FileText, type LucideIcon } from "lucide-react";
import type { ChatMessage as Message, Citation, ResearchPaper } from "@/lib/types";
import Link from "next/link";
import { ShowOnPage } from "./show-on-page";
export function GlassCard({ className, ...p }: React.ComponentProps<"section">) {
  return <section className={twMerge("glass rounded-xl p-5", className)} {...p} />;
}
export function StatCard({ label, value, icon: Icon }: { label: string; value: number; icon: LucideIcon }) {
  return <GlassCard className="flex items-end justify-between"><div><p className="font-serif text-4xl">{value}</p><p className="text-sm text-silver">{label}</p></div><Icon aria-hidden className="text-taupe" /></GlassCard>;
}
export function PaperCard({ paper, onDelete }: { paper: ResearchPaper; onDelete: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const remove = async () => { setBusy(true); setError(""); try { await onDelete(); } catch (e) { setError((e as Error).message); setBusy(false); } };
  return <GlassCard className="border-l-4 border-l-taupe hover:border-silver/60">
    <h3 className="text-lg">{paper.title}</h3>
    <p className="mt-1 text-sm text-silver">{paper.authors}, {paper.year ?? "n.d."}. {paper.pages} pages. {paper.status}.{paper.indexed !== undefined && (paper.processing_status === "no_text" ? " No readable text." : paper.indexed ? " Ready for chat." : " Not yet indexed.")}</p>
    <div className="mt-3 flex gap-4 text-sm underline underline-offset-4"><Link href={`/summary?paper=${paper.id}`}>View summary</Link><Link href={`/chat?paper=${paper.id}`}>Open chat</Link>{!confirming && <button type="button" className="underline underline-offset-4" onClick={() => setConfirming(true)}>Delete</button>}</div>
    {confirming && <div role="group" aria-label="Confirm deletion" className="mt-3 flex flex-wrap items-center gap-2 text-sm"><span>Delete this paper and its chats?</span><Button disabled={busy} onClick={remove}>Delete paper</Button><Button variant="ghost" disabled={busy} onClick={() => setConfirming(false)}>Keep it</Button></div>}
    {error && <p role="alert" className="mt-2 text-sm text-red-200">{error}</p>}
  </GlassCard>;
}
export function CitationCard({ citation: c, paperId }: { citation: Citation; paperId?: string }) {
  return <details className="mt-2 rounded-lg border border-silver/30 bg-charcoal/50 p-3 text-sm"><summary className="cursor-pointer">Page {c.page}, {c.section}</summary><p className="mt-2 text-silver">{c.excerpt}</p>{paperId && <ShowOnPage paperId={paperId} page={c.page} quote={c.excerpt} />}</details>;
}
export function ChatMessage({ message: m, paperId }: { message: Message; paperId?: string }) {
  const me = m.role === "user";
  const [copied, setCopied] = useState(false);
  return <li className={`flex gap-3 ${me ? "flex-row-reverse" : ""}`}>
    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-silver/40 text-xs">{me ? "You" : "AI"}</span>
    <div className={`min-w-0 max-w-[75ch] break-words rounded-xl p-3.5 ${me ? "bg-mocha" : "glass"}`}><p className="whitespace-pre-wrap">{m.text}</p>{!me && <button type="button" className="mt-2 text-xs underline" onClick={() => navigator.clipboard?.writeText(m.text).then(() => setCopied(true))}>{copied ? "Copied" : "Copy answer"}</button>}{m.citations?.map((c, i) => <CitationCard key={i} citation={c} paperId={paperId} />)}</div>
  </li>;
}
export function EmptyState({ title, hint, children }: { title: string; hint: string; children?: React.ReactNode }) {
  return <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-silver/35 p-10 text-center"><FileText aria-hidden className="text-taupe" /><h2 className="text-2xl">{title}</h2><p className="text-silver">{hint}</p>{children}</div>;
}
export function LoadingState({ label = "Loading" }: { label?: string }) {
  return <p role="status" className="animate-pulse p-3 text-silver">{label}…</p>;
}
export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <div role="alert" className="rounded-xl border border-red-300/50 p-5 text-red-200"><p>{message}</p><Button variant="ghost" className="mt-3" onClick={retry}>Try again</Button></div>;
}
