export interface User { id: string; email: string }
export type PaperStatus = "Summarised" | "Unread";
export interface ResearchPaper { id: string; title: string; authors: string; year: number | null; pages: number; status: PaperStatus; processing_status?: "ready" | "no_text"; indexed?: boolean }
export interface Citation { page: number; section: string; excerpt: string }
export interface ChatMessage { id: string; role: "user" | "ai"; text: string; citations?: Citation[] }
export interface Conversation { id: string; paperId: string; title: string; messages: ChatMessage[] }
export interface Summary { paperId: string; sections: { heading: string; body: string }[]; truncated?: boolean }
export interface CrossAnswer { answer: string; citations: { paper_id: string; title: string; page_number: number; excerpt: string }[] }
