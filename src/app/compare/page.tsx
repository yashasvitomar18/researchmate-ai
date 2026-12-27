"use client";
import { useState } from "react";
import { AppShell } from "@/components/nav";
import { EmptyState, ErrorState, GlassCard, LoadingState } from "@/components/ui";
import { ShowOnPage } from "@/components/show-on-page";
import { Button } from "@/components/ui/button";
import { useAsync } from "@/hooks/use-async";
import { askAcross, getPaper, isMock, listPapers } from "@/lib/api";
import type { CrossAnswer, Summary } from "@/lib/types";
const presets = ["Where do these papers agree or conflict?", "How do the methodologies differ?", "What research gaps remain?"];
type Row = { id: string; title: string; summary: Summary | null };
export default function Compare() {
  const { data, error, loading, retry } = useAsync(listPapers, "papers");
  const [picked, setPicked] = useState<string[]>([]), [question, setQuestion] = useState(""), [busy, setBusy] = useState(""), [failure, setFailure] = useState("");
  const [rows, setRows] = useState<Row[]>([]), [reply, setReply] = useState<CrossAnswer>();
  const toggle = (id: string) => { setPicked((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]); setRows([]); setReply(undefined); };
  async function run(label: string, task: () => Promise<void>) {
    setBusy(label); setFailure("");
    try { await task(); } catch (e) { setFailure((e as Error).message); } finally { setBusy(""); }
  }
  const compare = () => run("Building the table", async () => {
    const found: Row[] = [];
    // one at a time, to stay within AI rate limits
    for (const id of picked) { const r = await getPaper(id); if (r) found.push({ id, title: r.paper.title, summary: r.summary }); }
    setRows(found);
  });
  const ask = (q: string) => run("Reading the selected papers", async () => { setReply(undefined); setQuestion(q); setReply(await askAcross(picked, q)); });
  const headings = [...new Set(rows.flatMap((r) => r.summary?.sections.map((s) => s.heading) ?? []))];
  const ready = picked.length >= 2 && picked.length <= 5 && !busy;
  return <AppShell title="Compare papers">
    {loading ? <LoadingState label="Loading papers" /> : error ? <ErrorState message={error} retry={retry} /> : (data?.length ?? 0) < 2 ? <EmptyState title="Two papers needed" hint="Upload at least two papers to compare them." /> :
    <div className="space-y-5">
      {isMock && <p className="text-sm text-silver">Demo mode: comparisons and answers use mock data.</p>}
      <GlassCard><fieldset disabled={!!busy}><legend className="mb-3">Select 2 to 5 papers</legend>{data?.map((p) => <label key={p.id} className="flex gap-3 py-1.5"><input type="checkbox" checked={picked.includes(p.id)} onChange={() => toggle(p.id)} />{p.title}</label>)}</fieldset>
        <Button className="mt-3" disabled={!ready} onClick={compare}>Compare side by side</Button></GlassCard>
      {rows.length > 0 && <GlassCard className="overflow-x-auto p-0"><table className="w-full text-left text-sm"><thead><tr><th scope="col" className="p-3">Aspect</th>{rows.map((r) => <th key={r.id} scope="col" className="min-w-52 p-3 font-serif text-base">{r.title}</th>)}</tr></thead>
        <tbody>{(headings.length ? headings : ["Summary"]).map((h) => <tr key={h} className="border-t border-silver/20 align-top"><th scope="row" className="p-3">{h}</th>{rows.map((r) => <td key={r.id} className="p-3 text-mist">{r.summary?.sections.find((s) => s.heading === h)?.body ?? "Not available"}</td>)}</tr>)}</tbody></table></GlassCard>}
      <GlassCard><h2 className="mb-3 text-2xl">Ask across papers</h2><div className="mb-3 flex flex-wrap gap-2">{presets.map((q) => <Button key={q} variant="ghost" disabled={!ready} onClick={() => ask(q)}>{q}</Button>)}</div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (ready && question.trim().length >= 3) void ask(question.trim()); }}><input aria-label="Question for selected papers" value={question} maxLength={2000} onChange={(e) => setQuestion(e.target.value)} className="field" placeholder="Ask about the selected papers" /><Button type="submit" disabled={!ready || question.trim().length < 3}>Ask</Button></form>
        {reply && <div aria-live="polite" className="mt-4"><p className="whitespace-pre-wrap">{reply.answer}</p>{reply.citations.map((c, i) => <details key={i} className="mt-2 rounded-lg border border-silver/30 p-3 text-sm"><summary className="cursor-pointer">{c.title}, page {c.page_number}</summary><p className="mt-2 text-silver">{c.excerpt}</p><ShowOnPage paperId={c.paper_id} page={c.page_number} quote={c.excerpt} /></details>)}</div>}</GlassCard>
      {busy && <LoadingState label={busy} />}
      {failure && <p role="alert" className="text-red-200">{failure}</p>}
    </div>}
  </AppShell>;
}
