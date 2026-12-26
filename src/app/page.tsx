import Link from "next/link";
import { Logo, Navbar } from "@/components/nav";
import { buttonVariants } from "@/components/ui/button";
import { CitationCard, GlassCard } from "@/components/ui";
const features = [["Ask your paper", "Question a paper in plain language and check each answer against its page."], ["Structured summaries", "Findings, methods and limitations laid out for quick reading."], ["A tidy library", "Search and filter the papers you are working through."]];
const steps = ["Upload a PDF", "Ask questions", "Review and cite"];
export default function Home() {
  return <><Navbar /><main className="mx-auto max-w-6xl px-5">
    <section className="grid items-center gap-12 py-16 md:grid-cols-[1.3fr_1fr] md:py-28">
      <div><h1 className="text-5xl leading-[1.05] md:text-7xl">Your Research, Reimagined with AI.</h1>
        <p className="mt-6 max-w-lg text-lg text-mist">ResearchMate AI helps you read, question and summarise research papers, with page references you can verify. This preview uses sample data.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/auth" className={buttonVariants()}>Get Started</Link><a href="#features" className={buttonVariants({ variant: "ghost" })}>Explore Features</a></div></div>
      <GlassCard className="rotate-1 p-7"><p className="font-serif text-xl">“What limits this method?”</p><p className="my-3 text-silver">Sample answer: accuracy drops on very long tables.</p><CitationCard citation={{ page: 9, section: "Limitations (sample)", excerpt: "Illustrative excerpt from a fictional paper." }} /></GlassCard>
    </section>
    <section id="features" className="py-14"><h2 className="mb-6 text-3xl">Features</h2><div className="grid gap-4 md:grid-cols-3">{features.map(([t, d]) => <GlassCard key={t}><h3 className="text-xl">{t}</h3><p className="mt-2 text-silver">{d}</p></GlassCard>)}</div></section>
    <section id="how" className="py-14"><h2 className="mb-6 text-3xl">How it works</h2><ol className="grid gap-4 md:grid-cols-3">{steps.map((s, i) => <li key={s} className="border-t border-silver/40 pt-4 font-serif text-xl">{i + 1}. {s}</li>)}</ol></section>
  </main><footer className="mx-auto mt-10 flex max-w-6xl flex-wrap justify-between gap-3 border-t border-silver/25 px-5 py-8 text-sm text-silver"><Logo /><p>Frontend demo. No AI processing yet.</p></footer></>;
}
