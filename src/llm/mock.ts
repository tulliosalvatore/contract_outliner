import type { GuidedQuestion, GuidedSession } from '../types';
import type {
  ChatRequest,
  ClauseTextRequest,
  LlmClient,
  QuestionsRequest,
} from './index';

// A deterministic, offline stand-in for a Claude-backed client.
// It produces plausible yes/no questions and jurisdiction-neutral clause
// prose so the full flow is clickable before a real API key is wired in.

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Per-clause question banks keyed by clause template id.
const QUESTION_BANK: Record<string, string[]> = {
  'license-grant': [
    'Is the license exclusive?',
    'Is the license limited to a specific territory?',
    'May the licensee sublicense the software?',
    'Is the license perpetual (as opposed to time-limited)?',
    'Is the license limited to internal business use only?',
  ],
  restrictions: [
    'Is reverse engineering prohibited?',
    'Is the licensee prohibited from sharing the software with third parties?',
    'Are there limits on the number of users or installations?',
  ],
  parties: [
    'Is one of the parties a company (rather than an individual)?',
    'Are there more than two parties to this agreement?',
    'Should the agreement include the parties’ registered addresses?',
  ],
  confidentiality: [
    'Should confidentiality obligations survive termination?',
    'Are there carve-outs for information already in the public domain?',
    'May confidential information be disclosed where required by law?',
  ],
  'confidential-info': [
    'Does Confidential Information include orally disclosed information?',
    'Must confidential information be marked as such to be protected?',
    'Does the definition cover information of third parties?',
  ],
  term: [
    'Is the term for a fixed period?',
    'Does the agreement renew automatically?',
    'May either party terminate for convenience on notice?',
  ],
  'term-termination': [
    'May either party terminate for material breach?',
    'Is there a cure period before termination for breach?',
    'Does the agreement renew automatically?',
    'May either party terminate for convenience on notice?',
  ],
  termination: [
    'May either party terminate for material breach?',
    'Is there a notice period for termination?',
    'Are there obligations that survive termination?',
  ],
  fees: [
    'Are the fees fixed (as opposed to variable)?',
    'Is payment due within a set number of days of invoice?',
    'Are late-payment charges applied?',
    'Are the fees exclusive of taxes?',
  ],
  'price-payment': [
    'Are prices fixed for the duration of the agreement?',
    'Is payment due in advance?',
    'Are late-payment charges applied?',
  ],
  liability: [
    'Is liability capped at a fixed amount?',
    'Are indirect and consequential damages excluded?',
    'Are certain liabilities (e.g. fraud) carved out from the cap?',
  ],
  warranties: [
    'Does the providing party give express performance warranties?',
    'Are all other warranties expressly disclaimed?',
    'Is there a defined warranty period?',
  ],
  indemnification: [
    'Is the indemnity limited to third-party claims?',
    'Does the indemnity cover intellectual-property infringement?',
    'Is the indemnity mutual?',
  ],
  'governing-law': [
    'Have the parties agreed on a governing law?',
    'Should disputes go to the courts (rather than arbitration)?',
  ],
  'dispute-resolution': [
    'Will disputes be resolved by arbitration?',
    'Is there a requirement to attempt good-faith negotiation first?',
    'Is the forum a single agreed location?',
  ],
  'ip-ownership': [
    'Does the providing party retain all intellectual property rights?',
    'Are any rights assigned to the other party?',
    'Are pre-existing materials excluded from any assignment?',
  ],
  'deliverables-ip': [
    'Does the client own the deliverables on full payment?',
    'Does the provider retain ownership of pre-existing materials?',
    'Is the client granted a license to use background materials?',
  ],
  'data-protection': [
    'Will personal data be processed under the agreement?',
    'Are specific security measures required?',
    'Are international data transfers contemplated?',
  ],
  'non-compete': [
    'Is there a post-employment non-compete restriction?',
    'Is there a non-solicitation of employees restriction?',
    'Is there a non-solicitation of customers restriction?',
  ],
};

// Generic fallback questions for any clause not in the bank.
const GENERIC_QUESTIONS = (clauseTitle: string): string[] => [
  `Should the "${clauseTitle}" clause impose obligations on both parties (rather than one)?`,
  `Are there any conditions or exceptions that apply to this "${clauseTitle}" clause?`,
  `Should this clause cross-reference other parts of the agreement?`,
];

function buildQuestions(req: QuestionsRequest, clauseId: string): GuidedQuestion[] {
  const bank = QUESTION_BANK[clauseId] ?? GENERIC_QUESTIONS(req.clauseTitle);
  return bank.map((text, i) => ({ id: `q${i + 1}`, text }));
}

// Turn a single yes/no answer into a sentence of clause prose.
function sentenceFor(question: string, answer: 'yes' | 'no'): string {
  const q = question.replace(/\?$/, '');
  // Very light heuristic phrasing; a real model produces far better text.
  if (answer === 'yes') {
    return `The parties agree that ${lowerFirst(stripLeadIn(q))}.`;
  }
  return `The parties agree that it is not the case that ${lowerFirst(stripLeadIn(q))}.`;
}

function stripLeadIn(q: string): string {
  return q
    .replace(/^(Is|Are|Does|Do|May|Should|Must|Will|Have|Has)\s+/i, '')
    .trim();
}

function lowerFirst(s: string): string {
  return s.length ? s[0].toLowerCase() + s.slice(1) : s;
}

export const mockLlm: LlmClient = {
  async generateQuestions(req: QuestionsRequest): Promise<GuidedQuestion[]> {
    await delay(500);
    // Derive a clause id from the title for the bank lookup.
    const clauseId = req.clauseTitle
      .toLowerCase()
      .replace(/&/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    return buildQuestions(req, clauseId);
  },

  async generateClauseText(req: ClauseTextRequest): Promise<string> {
    await delay(700);
    const { session, clauseTitle } = req;
    const answered = session.questions.filter((q) => session.answers[q.id]);
    const sentences = answered.map((q) =>
      sentenceFor(q.text, session.answers[q.id]),
    );

    // Decide condense vs. separate paragraphs:
    // few short answers -> one combined paragraph; otherwise group in pairs.
    const paragraphs: string[] = [];
    if (sentences.length === 0) {
      paragraphs.push(
        `[${clauseTitle}] — No guided answers were provided; add the substance of this clause here.`,
      );
    } else if (sentences.length <= 3) {
      paragraphs.push(sentences.join(' '));
    } else {
      for (let i = 0; i < sentences.length; i += 2) {
        paragraphs.push(sentences.slice(i, i + 2).join(' '));
      }
    }

    if (session.notes.trim()) {
      paragraphs.push(`In addition, the parties agree as follows: ${session.notes.trim()}`);
    }

    return paragraphs.join('\n\n');
  },

  async chat(req: ChatRequest): Promise<string> {
    await delay(600);
    const last = req.messages[req.messages.length - 1]?.content ?? '';
    const wordCount = req.documentText.split(/\s+/).filter(Boolean).length;
    return (
      `(Mock assistant) You asked: “${last}”. ` +
      `The current draft has about ${wordCount} words across the assembled clauses. ` +
      `Once a Claude API key is connected, I will answer questions about the document ` +
      `and propose concrete edits here.`
    );
  },
};
