import { useEffect, useState } from 'react';
import { llm } from '../llm';
import type { GuidedAnswer, GuidedQuestion, GuidedSession } from '../types';

interface Props {
  contractTypeName: string;
  clauseTitle: string;
  clauseDescription: string;
  initial?: GuidedSession;
  /** Called when the user generates clause text. */
  onGenerated: (body: string, session: GuidedSession) => void;
}

export default function GuidedFlow({
  contractTypeName,
  clauseTitle,
  clauseDescription,
  initial,
  onGenerated,
}: Props) {
  const [questions, setQuestions] = useState<GuidedQuestion[]>(initial?.questions ?? []);
  const [answers, setAnswers] = useState<Record<string, GuidedAnswer>>(
    initial?.answers ?? {},
  );
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [loadingQ, setLoadingQ] = useState(!initial);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    setLoadingQ(true);
    llm
      .generateQuestions({ contractTypeName, clauseTitle, clauseDescription })
      .then((qs) => {
        if (!cancelled) {
          setQuestions(qs);
          setLoadingQ(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [contractTypeName, clauseTitle, clauseDescription, initial]);

  const setAnswer = (qid: string, a: GuidedAnswer) =>
    setAnswers((prev) => ({ ...prev, [qid]: a }));

  const answeredCount = questions.filter((q) => answers[q.id]).length;

  const generate = async () => {
    setGenerating(true);
    const session: GuidedSession = { questions, answers, notes };
    const body = await llm.generateClauseText({ contractTypeName, clauseTitle, session });
    setGenerating(false);
    onGenerated(body, session);
  };

  if (loadingQ) {
    return (
      <div className="loading">
        <span className="spinner" />
        Generating guiding questions for “{clauseTitle}”…
      </div>
    );
  }

  return (
    <div>
      <p className="pane-hint" style={{ marginBottom: 4 }}>
        Answer the yes/no questions below. Leave any unanswered to skip them. Add
        anything not covered in the notes field, then generate the clause text.
      </p>
      {questions.map((q) => (
        <div className="q-item" key={q.id}>
          <div className="q-text">{q.text}</div>
          <div className="yn-group">
            <button
              className={`yn ${answers[q.id] === 'yes' ? 'active-yes' : ''}`}
              onClick={() => setAnswer(q.id, 'yes')}
            >
              Yes
            </button>
            <button
              className={`yn ${answers[q.id] === 'no' ? 'active-no' : ''}`}
              onClick={() => setAnswer(q.id, 'no')}
            >
              No
            </button>
          </div>
        </div>
      ))}

      <div style={{ marginTop: 18 }}>
        <div className="q-text">Additional notes (anything not covered above)</div>
        <textarea
          className="notes"
          placeholder="e.g. The license is limited to the EU region and excludes affiliates."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 12 }}>
        <button className="btn primary" onClick={generate} disabled={generating}>
          {generating ? (
            <>
              <span className="spinner" /> Generating…
            </>
          ) : (
            'Generate clause text'
          )}
        </button>
        <span className="pane-hint" style={{ margin: 0 }}>
          {answeredCount} of {questions.length} answered
        </span>
      </div>
    </div>
  );
}
