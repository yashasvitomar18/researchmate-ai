import * as mock from "../mock";
import type { ChatMessage, ResearchPaper, Summary, User } from "../types";
import { ApiError, delay, isMock, json, request, setToken } from "./client";
export { isMock };
// Proposed FastAPI routes; adjust here when the backend exists.
export async function listPapers(): Promise<ResearchPaper[]> {
  if (!isMock) return request("/papers");
  await delay(); return mock.papers;
}
export async function getPaper(id: string): Promise<{ paper: ResearchPaper; summary: Summary | null } | null> {
  if (!isMock) {
    const missing = (e: unknown) => { if (e instanceof ApiError && (e.status === 404 || e.status === 422)) return null; throw e; };
    const url = `/papers/${encodeURIComponent(id)}`;
    const paper = await request<ResearchPaper>(url).catch(missing);
    if (!paper) return null;
    const result = await request<{ summary: string }>(`${url}/summary`).catch(missing);
    return { paper, summary: result && { paperId: id, sections: [{ heading: "Summary", body: result.summary }] } };
  }
  await delay();
  const paper = mock.papers.find((p) => p.id === id);
  return paper ? { paper, summary: mock.summaries.find((s) => s.paperId === id) ?? null } : null;
}
export async function askPaper(paperId: string, question: string): Promise<ChatMessage> {
  void paperId; // chat stays mocked until the AI phase adds a message endpoint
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
