import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Header from '../components/Header';
import { assembleText, exportToPdf, exportToWord } from '../export/exporters';
import { llm } from '../llm';
import { getProject, saveProject } from '../store/projects';
import type { ChatMessage, Project } from '../types';

const paragraphs = (body: string): string[] =>
  body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

export default function ReviewPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!projectId) return;
    const p = getProject(projectId);
    if (!p) {
      navigate('/');
      return;
    }
    setProject(p);
  }, [projectId, navigate]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [project?.chat.length, thinking]);

  const docText = useMemo(() => (project ? assembleText(project) : ''), [project]);

  if (!project) return null;

  const pushChat = (msgs: ChatMessage[]) => {
    setProject((prev) => {
      if (!prev) return prev;
      const next = { ...prev, chat: [...prev.chat, ...msgs] };
      saveProject(next);
      return next;
    });
  };

  const send = async () => {
    const text = input.trim();
    if (!text || thinking) return;
    const userMsg: ChatMessage = { role: 'user', content: text };
    const history = [...project.chat, userMsg];
    pushChat([userMsg]);
    setInput('');
    setThinking(true);
    const reply = await llm.chat({ messages: history, documentText: docText });
    setThinking(false);
    pushChat([{ role: 'assistant', content: reply }]);
  };

  return (
    <div className="builder-wrap">
      <Header
        actions={
          <>
            <button className="btn" onClick={() => navigate(`/build/${project.id}`)}>
              ← Edit clauses
            </button>
            <button className="btn" onClick={() => exportToPdf(project)}>
              Export PDF
            </button>
            <button className="btn primary" onClick={() => exportToWord(project)}>
              Export Word
            </button>
          </>
        }
      />

      <div className="review-cols">
        {/* LEFT: assembled document */}
        <div className="doc-pane">
          <div className="doc-sheet">
            <div className="disclaimer">
              ⚖️ This draft is jurisdiction-neutral and generated for structuring
              purposes only. It is not legal advice — have qualified counsel review
              and adapt it to the applicable governing law before use.
            </div>
            <h1>{project.title}</h1>
            {project.clauses.length === 0 && (
              <div className="empty-state">No clauses added yet.</div>
            )}
            {project.clauses.map((c, i) => (
              <div className="doc-clause" key={c.id}>
                <h2>
                  {i + 1}. {c.title}
                </h2>
                {paragraphs(c.body).length === 0 ? (
                  <p className="empty-mark">[To be completed]</p>
                ) : (
                  paragraphs(c.body).map((p, j) => <p key={j}>{p}</p>)
                )}
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: document chat */}
        <div className="chat-pane">
          <div className="chat-head">💬 Ask the document</div>
          <div className="chat-log" ref={logRef}>
            {project.chat.length === 0 && !thinking && (
              <div className="chat-empty">
                Ask a question about the draft, or request an edit.
                <br />
                e.g. “Summarise the termination rights” or “Make the liability cap
                mutual.”
              </div>
            )}
            {project.chat.map((m, i) => (
              <div key={i} className={`bubble ${m.role}`}>
                {m.content}
              </div>
            ))}
            {thinking && (
              <div className="bubble assistant">
                <span className="spinner" /> Thinking…
              </div>
            )}
          </div>
          <div className="chat-input-row">
            <input
              value={input}
              placeholder="Ask about the document…"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
            />
            <button className="btn primary" onClick={send} disabled={thinking}>
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
