import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { CONTRACT_TYPES } from '../data/contractTypes';
import { createProject, deleteProject, listProjects } from '../store/projects';
import type { Project } from '../types';

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

export default function HomePage() {
  const navigate = useNavigate();
  const [drafts, setDrafts] = useState<Project[]>([]);

  useEffect(() => setDrafts(listProjects()), []);

  const startContract = (typeId: string, typeName: string) => {
    const project = createProject(typeId, typeName);
    navigate(`/build/${project.id}`);
  };

  const removeDraft = (id: string) => {
    deleteProject(id);
    setDrafts(listProjects());
  };

  return (
    <>
      <Header />
      <div className="container">
        {drafts.length > 0 && (
          <div className="drafts">
            <h2>Your drafts</h2>
            {drafts.map((d) => (
              <div className="draft-row" key={d.id}>
                <div>
                  <div style={{ fontWeight: 600 }}>{d.title}</div>
                  <div className="meta">
                    {d.contractTypeName} · {d.clauses.length} clauses · updated{' '}
                    {new Date(d.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn sm" onClick={() => navigate(`/build/${d.id}`)}>
                    Open
                  </button>
                  <button className="btn sm danger" onClick={() => removeDraft(d.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <h1 className="page-title">Start a new contract</h1>
        <p className="page-subtitle">
          Choose a contract type to begin building its structure, clause by clause.
        </p>

        <div className="gallery">
          {CONTRACT_TYPES.map((t) => (
            <div
              className="card"
              key={t.id}
              onClick={() => startContract(t.id, t.name)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && startContract(t.id, t.name)}
            >
              <span className="card-icon">{initials(t.name)}</span>
              <div className="card-name">{t.name}</div>
              <div className="card-blurb">{t.blurb}</div>
              <div className="card-meta">{t.clauses.length} suggested clauses</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
