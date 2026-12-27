"use client";
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/nav";
import { EmptyState, ErrorState, GlassCard, LoadingState } from "@/components/ui";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsync } from "@/hooks/use-async";
import { getPaper, isMock, listPapers } from "@/lib/api";
import type { ResearchPaper, Summary } from "@/lib/types";
const cite = (p: ResearchPaper) => `${p.authors} (${p.year ?? "n.d."}). ${p.title}.${isMock ? " Fictional sample, not for citation." : ""}`;
function download(p: ResearchPaper, s: Summary) {
  const body = [`${isMock ? "SAMPLE SUMMARY (mock data)\n" : ""}${p.title}`, ...s.sections.map((x) => `${x.heading}\n${x.body}`), cite(p)].join("\n\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: `summary-${p.id}.txt` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function View() {
  const wanted = useSearchParams().get("paper");
  const { data, error, loading, retry } = useAsync(async () => {
    const id = wanted ?? (await listPapers())[0]?.id; // the sidebar link opens the newest paper
    return id ? getPaper(id) : null;
  }, wanted ?? "newest");
  if (loading) return <LoadingState label={isMock ? "Loading summary" : "Preparing summary. The first time can take a minute"} />;
  if (error) return <ErrorState message={error} retry={retry} />;
  const back = <Link href="/dashboard" className={buttonVariants()}>Back to dashboard</Link>;
  if (!data) return <EmptyState title={wanted ? "Paper not found" : "No papers yet"} hint={wanted ? "Choose a paper from your library." : "Upload a paper to see its summary."}>{back}</EmptyState>;
  const { paper: p, summary } = data;
  return <article className="max-w-3xl space-y-4">
    <h2 className="text-2xl md:text-3xl">{p.title}</h2>
    <p className="text-silver">{p.authors}, {p.year ?? "n.d."}. {p.pages} pages.{isMock && " Fictional sample paper."}</p>
    {summary?.truncated && <p role="status" className="text-red-200">This paper is long, so the summary covers only its first part.</p>}
    {summary ? <><Button onClick={() => download(p, summary)}>Download summary</Button>
      {summary.sections.map((x) => <GlassCard key={x.heading}><h3 className="text-xl">{x.heading}</h3><p className="mt-2 leading-relaxed text-mist">{x.body}</p></GlassCard>)}
      <GlassCard><h3 className="text-xl">Citation information</h3><p className="mt-2 text-mist">{cite(p)}</p></GlassCard></>
      : <EmptyState title="No summary yet" hint="This paper has not been summarised.">{back}</EmptyState>}
  </article>;
}
export default function SummaryPage() {
  return <AppShell title="Research summary"><Suspense fallback={<LoadingState />}><View /></Suspense></AppShell>;
}
