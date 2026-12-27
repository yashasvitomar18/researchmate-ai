"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Send, Trash2 } from "lucide-react";
import { AppShell } from "@/components/nav";
import { ChatMessage, EmptyState, ErrorState, LoadingState } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { useAsync } from "@/hooks/use-async";
import { askPaper, createConversation, deleteConversation, isMock, listConversations, listPapers } from "@/lib/api";
import type { ChatMessage as Message, Conversation, ResearchPaper } from "@/lib/types";
const suggestions = ["What is the main contribution?", "Explain the methodology", "What are the limitations?"];
function Workspace({ papers, initial, saved, wanted }: { papers: ResearchPaper[]; initial: string; saved: Conversation[]; wanted: string | null }) {
  const [paperId, setPaperId] = useState(initial);
  const [chats, setChats] = useState<Conversation[]>(() => isMock ? [{ id: "first", paperId: initial, title: "New chat", messages: [] }] : saved);
  const [active, setActive] = useState(() => isMock ? "first" : (wanted ? saved.find((c) => c.paperId === wanted) : saved[0])?.id ?? ""), [text, setText] = useState(""), [busy, setBusy] = useState(""), [failed, setFailed] = useState<{ id: string; q: string; message: string }>();
  const [notice, setNotice] = useState("");
  const chat = chats.find((c) => c.id === active);
  const add = (id: string, m: Message) => setChats((all) => all.map((c) => c.id === id ? { ...c, title: c.messages.length ? c.title : m.text, messages: [...c.messages, m] } : c));
  async function answer(c: Conversation, q: string) {
    setBusy(c.id); setFailed(undefined);
    try { add(c.id, await askPaper(c.id, c.paperId, q)); } catch (e) { setFailed({ id: c.id, q, message: (e as Error).message }); } finally { setBusy(""); }
  }
  function send(value: string) {
    const q = value.trim();
    if (!q || !chat || busy) return;
    setText(""); add(chat.id, { id: crypto.randomUUID(), role: "user", text: q }); void answer(chat, q);
  }
  async function newChat() {
    setNotice("");
    try { const c = await createConversation(paperId); setChats((all) => [c, ...all]); setActive(c.id); setText(""); }
    catch (e) { setNotice((e as Error).message); }
  }
  async function remove() {
    setNotice("");
    try { await deleteConversation(active); } catch (e) { return setNotice((e as Error).message); }
    const rest = chats.filter((c) => c.id !== active); setChats(rest); setActive(rest[0]?.id ?? "");
  }
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
    <div className="space-y-3">
      <select aria-label="Paper for new chats" value={paperId} onChange={(e) => setPaperId(e.target.value)} className="field">{papers.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
      <Button className="w-full" onClick={newChat}><Plus size={16} />New chat</Button>
      {notice && <p role="alert" className="text-sm text-red-200">{notice}</p>}
      <nav aria-label="Conversations" className="flex gap-2 overflow-x-auto p-1 lg:flex-col">{chats.map((c) => <button key={c.id} onClick={() => setActive(c.id)} aria-pressed={active === c.id} className="glass w-52 shrink-0 rounded-lg p-3 text-left text-sm hover:bg-mist/10 aria-pressed:!border-champagne lg:w-full"><span className="block truncate font-semibold">{c.title}</span><span className="block truncate text-silver">{papers.find((p) => p.id === c.paperId)?.title}</span></button>)}</nav>
    </div>
    {!chat ? <EmptyState title="No conversations" hint="Start a new chat to ask about a paper."><Button onClick={newChat}>New chat</Button></EmptyState> :
    <section className="glass flex min-h-[65vh] min-w-0 flex-col rounded-xl p-4">
      <div className="mb-4 flex items-start justify-between gap-3 text-sm text-silver"><p>{isMock ? "Demo mode: AI responses and citations are mock data. Chats reset when you leave this page." : "Answers are AI generated from your paper. Check the cited pages."}</p><Button variant="ghost" aria-label="Delete conversation" disabled={!!busy} onClick={remove}><Trash2 size={16} /></Button></div>
      {chat.messages.length ? <ul aria-live="polite" className="space-y-4"><AnimatePresence initial={false}>{chat.messages.map((m) => <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><ChatMessage message={m} paperId={chat.paperId} /></motion.div>)}</AnimatePresence></ul> : <EmptyState title="Start a conversation" hint="Pick a suggested question or write your own." />}
      {busy === chat.id && <LoadingState label={isMock ? "Preparing mock response" : "Reading the paper"} />}
      {failed?.id === chat.id && <ErrorState message={failed.message} retry={() => void answer(chat, failed.q)} />}
      <div className="mt-auto pt-4"><div className="mb-3 flex flex-wrap gap-2">{suggestions.map((s) => <Button key={s} variant="ghost" disabled={!!busy} onClick={() => send(s)}>{s}</Button>)}</div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}><input aria-label="Your question" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about this paper" className="field" /><Button type="submit" aria-label="Send" disabled={!!busy || !text.trim()}><Send size={18} /></Button></form></div>
    </section>}
  </div>;
}
function Loader() {
  const wanted = useSearchParams().get("paper");
  const { data, error, loading, retry } = useAsync(listPapers, "papers");
  const history = useAsync(listConversations, "conversations");
  if (loading || history.loading) return <LoadingState label="Loading chats" />;
  if (error || history.error) return <ErrorState message={error ?? history.error ?? ""} retry={() => { retry(); history.retry(); }} />;
  if (!data?.length) return <EmptyState title="No papers yet" hint="Upload a paper to start chatting." />;
  return <Workspace papers={data} initial={data.find((p) => p.id === wanted)?.id ?? data[0].id} saved={history.data ?? []} wanted={wanted} />;
}
export default function Chat() {
  return <AppShell title="Research chat"><Suspense fallback={<LoadingState />}><Loader /></Suspense></AppShell>;
}
