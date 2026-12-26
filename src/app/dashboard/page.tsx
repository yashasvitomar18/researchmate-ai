"use client";
import Link from "next/link";
import { useState } from "react";
import { BookOpen, FileCheck, Files } from "lucide-react";
import { AppShell } from "@/components/nav";
import { EmptyState, ErrorState, GlassCard, LoadingState, PaperCard, StatCard } from "@/components/ui";
import { Button, buttonVariants } from "@/components/ui/button";
import { deletePaper, isMock, listPapers } from "@/lib/api";
import { useAsync } from "@/hooks/use-async";
export default function Dashboard() {
  const [q, setQ] = useState(""), [status, setStatus] = useState("All"), [fresh, setFresh] = useState(false), [sort, setSort] = useState("Newest");
  const { data, error, loading, retry } = useAsync(listPapers, "papers");
  const papers = data ?? [];
  const all = fresh ? [] : papers;
  const shown = all.filter((p) => (status === "All" || p.status === status) && `${p.title} ${p.authors}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => sort === "Newest" ? (b.year ?? 0) - (a.year ?? 0) : a.title.localeCompare(b.title));
  const upload = <Link href="/upload" className={buttonVariants()}>Upload Research Paper</Link>;
  return <AppShell title="Welcome to your library">
    <div className="mb-6 flex flex-wrap gap-3">{upload}{isMock && <Button variant="ghost" aria-pressed={fresh} onClick={() => setFresh(!fresh)}>{fresh ? "Show sample library" : "Preview new-user view"}</Button>}</div>
    <div className="grid gap-4 sm:grid-cols-3"><StatCard label={isMock ? "Sample papers" : "Papers"} value={all.length} icon={Files} /><StatCard label="Summarised" value={all.filter((p) => p.status === "Summarised").length} icon={FileCheck} /><StatCard label="Unread" value={all.filter((p) => p.status === "Unread").length} icon={BookOpen} /></div>
    {loading ? <LoadingState label="Loading library" /> : error ? <ErrorState message={error} retry={retry} /> : !all.length ? <div className="mt-8"><EmptyState title="No papers yet" hint="Upload your first PDF to start your library.">{upload}</EmptyState></div> :
    <div className="mt-8 grid items-start gap-6 xl:grid-cols-[2fr_1fr]"><div className="space-y-3"><h2 className="text-2xl">Recent papers</h2>
      <div className="flex flex-wrap gap-3"><input aria-label="Search papers" placeholder="Search title or author" value={q} onChange={(e) => setQ(e.target.value)} className="field !w-auto flex-1 basis-48" />
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="field !w-auto"><option>All</option><option>Summarised</option><option>Unread</option></select>
        <select aria-label="Sort papers" value={sort} onChange={(e) => setSort(e.target.value)} className="field !w-auto"><option>Newest</option><option>Title</option></select></div>
      {shown.length ? shown.map((p) => <PaperCard key={p.id} paper={p} onDelete={async () => { await deletePaper(p.id); retry(); }} />) : <EmptyState title="No matches" hint="Try another search or filter."><Button variant="ghost" onClick={() => { setQ(""); setStatus("All"); }}>Clear filters</Button></EmptyState>}</div>
      {isMock && <GlassCard><h2 className="mb-3 text-2xl">Recent activity</h2><ul className="space-y-3 text-sm text-mist"><li>Sample: summary viewed for Sparse Attention</li><li>Sample: question asked about Grounded Answers</li><li>Sample: Edge Devices paper added</li></ul></GlassCard>}</div>}
  </AppShell>;
}
