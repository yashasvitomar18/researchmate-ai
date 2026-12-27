import * as mock from "../mock";
import type { ChatMessage, Conversation, PaperCheck, Requirement, CrossAnswer, ResearchPaper, Summary, User } from "../types";
import { ApiError, delay, isMock, json, request, setToken } from "./client";
export { isMock };
// Proposed FastAPI routes; adjust here when the backend exists.
export async function listPapers(): Promise<ResearchPaper[]> {
  if (!isMock) return request("/papers");
  await delay(); return [...mock.papers];
}
export async function getPaper(id: string): Promise<{ paper: ResearchPaper; summary: Summary | null } | null> {
  if (!isMock) {
    const missing = (e: unknown) => { if (e instanceof ApiError && (e.status === 404 || e.status === 422)) return null; throw e; };
    const url = `/papers/${encodeURIComponent(id)}`;
    const paper = await request<ResearchPaper>(url).catch(missing);
    if (!paper) return null;
    const result = await request<{ sections: Summary["sections"]; truncated: boolean }>(`${url}/summary`).catch(missing);
    return { paper, summary: result && { paperId: id, sections: result.sections, truncated: result.truncated } };
  }
  await delay();
  const paper = mock.papers.find((p) => p.id === id);
  return paper ? { paper, summary: mock.summaries.find((s) => s.paperId === id) ?? null } : null;
}
type ApiMessage = { id: string; role: "user" | "assistant"; content: string; citations: { page_number: number; excerpt: string }[] };
const toMessage = (m: ApiMessage): ChatMessage => ({ id: m.id, role: m.role === "user" ? "user" : "ai", text: m.content, citations: m.citations.map((c) => ({ page: c.page_number, section: "uploaded paper", excerpt: c.excerpt })) });
type ApiSession = { id: string; paper_id: string; title: string };
const toConversation = (s: ApiSession, messages: ChatMessage[] = []): Conversation => ({ id: s.id, paperId: s.paper_id, title: s.title, messages });
export async function listConversations(): Promise<Conversation[]> {
  if (isMock) return [];
  const sessions = await request<ApiSession[]>("/chat/sessions");
  return Promise.all(sessions.map(async (s) => toConversation(s, (await request<ApiMessage[]>(`/chat/sessions/${s.id}/messages`)).map(toMessage))));
}
export async function createConversation(paperId: string): Promise<Conversation> {
  if (isMock) return { id: crypto.randomUUID(), paperId, title: "New chat", messages: [] };
  return toConversation(await request<ApiSession>("/chat/sessions", json({ paper_id: paperId })));
}
export async function deleteConversation(id: string): Promise<void> {
  if (!isMock) await request(`/chat/sessions/${id}`, { method: "DELETE" });
}
export const processPaper = (id: string) => request(`/papers/${id}/process`, { method: "POST" });
export async function askPaper(conversationId: string, paperId: string, question: string): Promise<ChatMessage> {
  if (!isMock) {
    await processPaper(paperId); // no-op when already indexed
    return toMessage(await request<ApiMessage>(`/chat/${conversationId}/message`, json({ content: question })));
  }
  await delay(900);
  return { id: crypto.randomUUID(), role: "ai", text: `Mock AI response: no model or PDF is connected. A real answer to “${question}” would appear here.`, citations: [{ page: 4, section: "Method (sample)", excerpt: "Illustrative excerpt, not from a real paper." }] };
}
export async function signIn(email: string, password: string, signup: boolean): Promise<User> {
  if (!isMock) {
    const body = json({ email, password });
    if (signup) await request("/auth/register", body);
    setToken((await request<{ access_token: string }>("/auth/login", body)).access_token);
    return request<User>("/auth/me");
  }
  await delay(); return { id: "demo", email };
}
export async function uploadPaper(file: File, onProgress: (percent: number) => void, fail = false): Promise<ResearchPaper | null> {
  if (!isMock) { const body = new FormData(); body.append("file", file); const paper = await request<ResearchPaper>("/papers/upload", { method: "POST", body }); onProgress(100); return paper; }
  for (let p = 10; p <= 100; p += 10) {
    await delay(150);
    if (fail && p === 60) throw new Error("Simulated upload failure. Try again.");
    onProgress(p);
  }
  return null;
}
export async function deletePaper(id: string): Promise<void> {
  if (!isMock) return request(`/papers/${id}`, { method: "DELETE" });
  const at = mock.papers.findIndex((p) => p.id === id);
  if (at >= 0) mock.papers.splice(at, 1); // lasts until the page is reloaded
}
export async function askAcross(paperIds: string[], question: string): Promise<CrossAnswer> {
  if (!isMock) {
    for (const id of paperIds) await processPaper(id);
    return request("/research/ask", json({ paper_ids: paperIds, question }));
  }
  await delay(700);
  return { answer: `Mock AI response: no model is connected. A real comparison for “${question}” would appear here.`, citations: paperIds.map((id) => ({ paper_id: id, title: mock.papers.find((p) => p.id === id)?.title ?? "Sample paper", page_number: 4, excerpt: "Illustrative excerpt, not from a real paper." })) };
}
export async function checkDesign(paperIds: string[], requirements: Requirement[]): Promise<PaperCheck[]> {
  if (!isMock) return request("/research/check", json({ paper_ids: paperIds, requirements }));
  await delay(700);
  return paperIds.map((id) => ({ paper_id: id, title: mock.papers.find((p) => p.id === id)?.title ?? "Sample paper", results: requirements.map((r) => ({ requirement: r.name, verdict: "not_stated" as const, reason: "Mock mode: no document is read. Connect the backend to check real PDFs.", value: "", page: null, quote: "", label: "" })) }));
}
export const pageImage = (paperId: string, page: number, quote: string, label = "") =>
  request<Blob>(`/papers/${paperId}/pages/${page}?${new URLSearchParams({ quote: quote.slice(0, 400), label })}`, {}, true);
