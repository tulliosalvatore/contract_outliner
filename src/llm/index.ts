import type { ChatMessage, GuidedQuestion, GuidedSession } from '../types';

// The single seam through which all LLM calls flow.
// Swap `mockLlm` for a real Claude-backed client later without touching the UI.

export interface QuestionsRequest {
  contractTypeName: string;
  clauseTitle: string;
  clauseDescription: string;
}

export interface ClauseTextRequest {
  contractTypeName: string;
  clauseTitle: string;
  session: GuidedSession;
}

export interface ChatRequest {
  messages: ChatMessage[];
  documentText: string;
}

export interface LlmClient {
  /** Generate a short list of yes/no questions to guide drafting of one clause. */
  generateQuestions(req: QuestionsRequest): Promise<GuidedQuestion[]>;
  /** Turn the yes/no answers + notes into clause prose (paragraphs split by \n\n). */
  generateClauseText(req: ClauseTextRequest): Promise<string>;
  /** Answer a question about, or request an edit to, the assembled document. */
  chat(req: ChatRequest): Promise<string>;
}

import { mockLlm } from './mock';

// To wire the real Claude API: implement LlmClient against a backend proxy
// (the API key must stay server-side) and return it here instead of mockLlm.
export const llm: LlmClient = mockLlm;
