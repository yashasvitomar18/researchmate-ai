"use client";
import { useState } from "react";
import { AppShell } from "@/components/nav";
import { ShowOnPage } from "@/components/show-on-page";
import { EmptyState, ErrorState, GlassCard, LoadingState } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { useAsync } from "@/hooks/use-async";
import { checkDesign, listPapers } from "@/lib/api";
import type { PaperCheck, Requirement } from "@/lib/types";
const blank: Requirement = { name: "", operator: "at_most", value: "", unit: "" };
const badge = { pass: "Pass", fail: "Fail", unverified: "Unverified", not_stated: "Not stated" };
const tone = { pass: "border-green-300 text-green-200", fail: "border-red-300 text-red-200", unverified: "border-amber-300 text-amber-200", not_stated: "border-silver text-silver" };
export default function Check() {
  const papers = useAsync(listPapers, "papers");
  const [picked, setPicked] = useState<string[]>([]), [needs, setNeeds] = useState<Requirement[]>([{ name: "Sleep current", operator: "at_most", value: "5", unit: "uA" }]);
  const [result, setResult] = useState<PaperCheck[]>(), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const change = (at: number, patch: Partial<Requirement>) => { setNeeds((all) => all.map((n, i) => i === at ? { ...n, ...patch } : n)); setResult(undefined); };
  async function run(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setResult(undefined);
    try { setResult(await checkDesign(picked, needs)); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  return <AppShell title="Design check">
    <p className="mb-6 text-silver">Test datasheets against your limits. Confirm the highlighted evidence before choosing a part; test conditions are not checked.</p>
    {papers.loading ? <LoadingState label="Loading documents" /> : papers.error ? <ErrorState message={papers.error} retry={papers.retry} /> : !papers.data?.length ? <EmptyState title="No documents yet" hint="Upload a datasheet first." /> :
    <form onSubmit={run} className="space-y-4"><fieldset disabled={busy} className="space-y-4">
      <GlassCard><h2 className="mb-2 text-xl">Documents (up to 5)</h2>{papers.data.map((p) => <label key={p.id} className="flex gap-3 py-1.5"><input type="checkbox" checked={picked.includes(p.id)} onChange={() => { setPicked((all) => all.includes(p.id) ? all.filter((x) => x !== p.id) : [...all, p.id]); setResult(undefined); }} />{p.title}</label>)}</GlassCard>
      <GlassCard className="space-y-3"><h2 className="text-xl">Requirements</h2>{needs.map((n, i) => <div key={i} className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_6rem_auto]">
        <input required minLength={2} aria-label="Parameter" placeholder="Parameter" className="field" value={n.name} onChange={(e) => change(i, { name: e.target.value })} />
        <select aria-label="Condition" className="field" value={n.operator} onChange={(e) => change(i, { operator: e.target.value as Requirement["operator"] })}><option value="at_most">at most</option><option value="at_least">at least</option><option value="includes">includes</option></select>
        <input required aria-label="Value" placeholder="Value" className="field" value={n.value} onChange={(e) => change(i, { value: e.target.value })} />
        <input required={n.operator !== "includes"} aria-label="Unit" placeholder="Unit" className="field" value={n.unit} onChange={(e) => change(i, { unit: e.target.value })} />
        <Button variant="ghost" aria-label="Remove requirement" disabled={needs.length === 1} onClick={() => { setNeeds((all) => all.filter((_, x) => x !== i)); setResult(undefined); }}>Remove</Button></div>)}
        <Button variant="ghost" disabled={needs.length >= 10} onClick={() => setNeeds((all) => [...all, blank])}>Add requirement</Button></GlassCard>
      <Button type="submit" disabled={!picked.length || picked.length > 5}>Check design</Button></fieldset></form>}
    {busy && <LoadingState label="Reading the documents" />}
    {error && <p role="alert" className="mt-4 text-red-200">{error}</p>}
    <div aria-live="polite" className="mt-6 space-y-4">{result?.map((d) => <GlassCard key={d.paper_id}><h2 className="mb-2 text-xl">{d.title}</h2><ul className="divide-y divide-silver/20">{d.results.map((r, i) => <li key={i} className="flex flex-wrap items-start gap-3 py-3">
      <span className={`rounded border px-2 py-0.5 text-xs font-semibold ${tone[r.verdict]}`}>{badge[r.verdict]}</span>
      <div className="min-w-0 flex-1"><p>{r.requirement}{r.value && `: ${r.value}`}</p><p className="text-sm text-silver">{r.reason}</p>{r.page && <ShowOnPage paperId={d.paper_id} page={r.page} quote={r.quote} label={r.label} />}</div></li>)}</ul></GlassCard>)}</div>
  </AppShell>;
}
