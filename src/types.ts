// Core data model for the Contract Outliner.

export interface ClauseTemplate {
  /** Stable id within a contract type, e.g. "parties". */
  id: string;
  title: string;
  /** Short hint shown in the palette. */
  description: string;
}

export interface ContractType {
  id: string;
  name: string;
  /** One-line summary shown on the gallery card. */
  blurb: string;
  /** Suggested clauses for this contract type (10–25). */
  clauses: ClauseTemplate[];
}

export type GuidedAnswer = 'yes' | 'no';

export interface GuidedQuestion {
  id: string;
  /** A yes/no question. */
  text: string;
}

export interface GuidedSession {
  questions: GuidedQuestion[];
  /** questionId -> answer */
  answers: Record<string, GuidedAnswer>;
  /** Free-text notes the user adds at the end. */
  notes: string;
}

/** A clause that the user has added to their contract (the left pane). */
export interface ClauseInstance {
  /** Unique instance id (so the same template can be added once; uses template id). */
  id: string;
  title: string;
  /** The generated or hand-written clause body (plain text, paragraphs split by \n\n). */
  body: string;
  /** How the body was produced. */
  source: 'empty' | 'guided' | 'manual';
  /** Saved guided session, if guided mode was used. */
  guided?: GuidedSession;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface Project {
  id: string;
  contractTypeId: string;
  contractTypeName: string;
  title: string;
  clauses: ClauseInstance[];
  chat: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}
