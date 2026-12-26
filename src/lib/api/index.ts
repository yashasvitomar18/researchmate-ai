import * as mock from "../mock";
import type { ChatMessage, ResearchPaper, Summary, User } from "../types";
import { delay, isMock, json, request } from "./client";
export { isMock };
// Proposed FastAPI routes; adjust here when the backend exists.
export async function listPapers(): Promise<ResearchPaper[]> {
  if (!isMock) return request("/papers");
  await delay(); return mock.papers;
}
export async function getPaper(id: string): Promise<{ paper: ResearchPaper; summary: Summary | null } | null> {
  if (!isMock) return request(`/papers/${encodeURIComponent(id)}`);
  await delay();
  const paper = mock.papers.find((p) => p.id === id);
  return paper ? { paper, summary: mock.summaries.find((s) => s.paperId === id) ?? null } : null;
}
export async function askPaper(paperId: string, question: string): Promise<ChatMessage> {
  if (!isMock) return request("/chat", json({ paperId, question }));
  await delay(900);
  return { id: crypto.randomUUID(), role: "ai", text: `Mock AI response: no model or PDF is connected. A real answer to “${question}” would appear here.`, citations: [{ page: 4, section: "Method (sample)", excerpt: "Illustrative excerpt, not from a real paper." }] };
}
export async function signIn(email: string, password: string, signup: boolean): Promise<User> {
  if (!isMock) return request(signup ? "/auth/signup" : "/auth/signin", json({ email, password }));
  await delay(); return { id: "demo", email };
}
export async function uploadPaper(file: File, onProgress: (percent: number) => void, fail = false): Promise<void> {
  if (!isMock) { const body = new FormData(); body.append("file", file); await request("/papers", { method: "POST", body }); return onProgress(100); }
  for (let p = 10; p <= 100; p += 10) {
    await delay(150);
    if (fail && p === 60) throw new Error("Simulated upload failure. Try again.");
    onProgress(p);
  }
}
