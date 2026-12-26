import type { ResearchPaper, Summary } from "../types";
// Fictional sample data
export const papers: ResearchPaper[] = [
  { id: "1", title: "Sparse Attention for Long-Document Retrieval", authors: "A. Sample, R. Demo", year: 2025, pages: 14, status: "Summarised" },
  { id: "2", title: "Energy-Aware Inference on Edge Devices", authors: "M. Example et al.", year: 2024, pages: 11, status: "Unread" },
  { id: "3", title: "Evaluating Grounded Answers in Scientific QA", authors: "J. Placeholder", year: 2026, pages: 19, status: "Summarised" },
];
const make = (paperId: string, bodies: string[]): Summary => ({ paperId, sections: ["Abstract", "Key findings", "Methodology", "Important insights", "Limitations"].map((heading, i) => ({ heading, body: bodies[i] })) });
export const summaries: Summary[] = [
  make("1", ["A fictional sparse attention scheme for retrieving passages from long documents.", "Sample result: quality stays near the dense baseline with less memory.", "Block-sparse attention compared with dense and sliding-window baselines.", "Which blocks are chosen matters more than how many.", "English text only; tables and figures are ignored."]),
  make("3", ["A fictional evaluation of whether scientific answers are supported by sources.", "Sample result: fluent answers are not always supported.", "Human raters compare each claim with its cited passage.", "Citation presence alone is a weak signal of support.", "Small sample set drawn from a single field."]),
];
