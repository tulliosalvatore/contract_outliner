import { useState } from 'react';
import type { ClauseInstance, GuidedSession } from '../types';
import GuidedFlow from './GuidedFlow';

interface Props {
  contractTypeName: string;
  clause: ClauseInstance;
  description: string;
  onSave: (updated: ClauseInstance) => void;
  onClose: () => void;
}

type Mode = 'choice' | 'manual' | 'guided';

export default function ClauseEditor({
  contractTypeName,
  clause,
  description,
  onSave,
  onClose,
}: Props) {
  // Open directly into the relevant mode if the clause already has content.
  const initialMode: Mode =
    clause.source === 'manual'
      ? 'manual'
      : clause.source === 'guided'
        ? 'guided'
        : 'choice';

  const [mode, setMode] = useState<Mode>(initialMode);
  const [body, setBody] = useState(clause.body);
  const [guided, setGuided] = useState<GuidedSession | undefined>(clause.guided);
  // Preview of generated text (guided mode), separate from saved body.
  const [preview, setPreview] = useState<string | null>(
    clause.source === 'guided' ? clause.body : null,
  );

  const saveManual = () => {
    onSave({ ...clause, body, source: body.trim() ? 'manual' : 'empty' });
  };

  const saveGuided = () => {
    if (preview == null) return;
    onSave({ ...clause, body: preview, source: 'guided', guided });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2>{clause.title}</h2>
            <div className="sub">{description}</div>
          </div>
          <button className="x-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="modal-body">
          {mode === 'choice' && (
            <div className="choice-grid">
              <button className="choice" onClick={() => setMode('manual')}>
                <div className="ch-title">✍️ Draft from scratch</div>
                <div className="ch-desc">
                  Write the clause text yourself in a free-form editor.
                </div>
              </button>
              <button className="choice" onClick={() => setMode('guided')}>
                <div className="ch-title">🤖 Guided drafting</div>
                <div className="ch-desc">
                  Answer a few yes/no questions and let the assistant assemble the
                  clause text for you.
                </div>
              </button>
            </div>
          )}

          {mode === 'manual' && (
            <div>
              <p className="pane-hint">
                Write the clause text. Separate paragraphs with a blank line.
              </p>
              <textarea
                className="clause-text"
                value={body}
                placeholder={`Enter the text of the "${clause.title}" clause…`}
                onChange={(e) => setBody(e.target.value)}
                autoFocus
              />
            </div>
          )}

          {mode === 'guided' && (
            <div>
              <GuidedFlow
                contractTypeName={contractTypeName}
                clauseTitle={clause.title}
                clauseDescription={description}
                initial={guided}
                onGenerated={(generatedBody, session) => {
                  setPreview(generatedBody);
                  setGuided(session);
                }}
              />
              {preview != null && (
                <div style={{ marginTop: 20 }}>
                  <div className="q-text">Generated clause text (editable)</div>
                  <p className="pane-hint" style={{ marginTop: 0 }}>
                    Review and tweak the text below before saving.
                  </p>
                  <textarea
                    className="clause-text"
                    value={preview}
                    onChange={(e) => setPreview(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-foot">
          <div>
            {mode !== 'choice' && clause.source === 'empty' && (
              <button className="btn ghost" onClick={() => setMode('choice')}>
                ← Back
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={onClose}>
              Cancel
            </button>
            {mode === 'manual' && (
              <button className="btn primary" onClick={saveManual}>
                Save clause
              </button>
            )}
            {mode === 'guided' && (
              <button className="btn primary" onClick={saveGuided} disabled={preview == null}>
                Save clause
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
