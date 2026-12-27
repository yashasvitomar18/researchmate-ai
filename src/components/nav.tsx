"use client";
import { clearToken } from "@/lib/api/client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, Columns3, ListChecks, FileText, LayoutDashboard, LogOut, Menu, MessageSquare, Upload, X } from "lucide-react";
const links = [["/dashboard", "Dashboard", LayoutDashboard], ["/upload", "Upload", Upload], ["/chat", "Research chat", MessageSquare], ["/summary", "Summary", FileText], ["/compare", "Compare", Columns3], ["/check", "Design check", ListChecks], ["/auth", "Sign out", LogOut]] as const;
export const Logo = () => <Link href="/" className="flex items-center gap-2 font-serif text-xl"><BookOpen aria-hidden className="text-silver" />ResearchMate AI</Link>;
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  return <nav aria-label="Main" className="grid gap-1">{links.map(([href, label, Icon]) =>
    <Link key={href} href={href} onClick={() => { if (href === "/auth") clearToken(); onNavigate?.(); }} aria-current={path === href ? "page" : undefined} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition hover:bg-mist/10 aria-[current=page]:bg-mist/15"><Icon aria-hidden size={18} />{label}</Link>)}</nav>;
}
export function Navbar() {
  return <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5"><Logo /><nav className="flex gap-5 text-sm"><Link href="/#features">Features</Link><Link href="/#how">How it works</Link><Link href="/auth">Sign in</Link></nav></header>;
}
export function AppShell({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <div className="md:grid md:grid-cols-[15rem_1fr]">
    <aside className="glass z-10 min-w-0 p-4 md:sticky md:top-0 md:h-screen">
      <div className="flex items-center justify-between"><Logo /><button className="md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button></div>
      <div className={`mt-6 ${open ? "" : "hidden md:block"}`}><Sidebar onNavigate={() => setOpen(false)} /></div>
    </aside>
    <main className="min-w-0 p-5 md:p-10"><h1 className="mb-7 text-3xl md:text-4xl">{title}</h1>{children}</main>
  </div>;
}
