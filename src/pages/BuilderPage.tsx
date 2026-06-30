import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ClauseEditor from '../components/ClauseEditor';
import Header from '../components/Header';
import SortableClause from '../components/SortableClause';
import { getContractType } from '../data/contractTypes';
import { getProject, saveProject } from '../store/projects';
import type { ClauseInstance, Project } from '../types';

export default function BuilderPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    const p = getProject(projectId);
    if (!p) {
      navigate('/');
      return;
    }
    setProject(p);
  }, [projectId, navigate]);

  const contractType = useMemo(
    () => (project ? getContractType(project.contractTypeId) : undefined),
    [project],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  if (!project || !contractType) return null;

  // Persist any change to the project.
  const update = (mutate: (p: Project) => Project) => {
    setProject((prev) => {
      if (!prev) return prev;
      const next = mutate(prev);
      saveProject(next);
      return next;
    });
  };

  const addedIds = new Set(project.clauses.map((c) => c.id));

  const addClause = (templateId: string, title: string) => {
    if (addedIds.has(templateId)) return;
    const instance: ClauseInstance = {
      id: templateId,
      title,
      body: '',
      source: 'empty',
    };
    update((p) => ({ ...p, clauses: [...p.clauses, instance] }));
  };

  const removeClause = (id: string) =>
    update((p) => ({ ...p, clauses: p.clauses.filter((c) => c.id !== id) }));

  const saveClause = (updated: ClauseInstance) => {
    update((p) => ({
      ...p,
      clauses: p.clauses.map((c) => (c.id === updated.id ? updated : c)),
    }));
    setEditingId(null);
  };

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    update((p) => {
      const oldIndex = p.clauses.findIndex((c) => c.id === active.id);
      const newIndex = p.clauses.findIndex((c) => c.id === over.id);
      return { ...p, clauses: arrayMove(p.clauses, oldIndex, newIndex) };
    });
  };

  const editingClause = project.clauses.find((c) => c.id === editingId) || null;
  const editingTemplate = contractType.clauses.find((t) => t.id === editingId);

  const draftedCount = project.clauses.filter(
    (c) => c.source !== 'empty' && c.body.trim(),
  ).length;

  return (
    <div className="builder-wrap">
      <Header />
      <div className="builder-bar">
        <input
          className="title-input"
          value={project.title}
          onChange={(e) => update((p) => ({ ...p, title: e.target.value }))}
        />
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="pane-hint" style={{ margin: 0 }}>
            {draftedCount}/{project.clauses.length} clauses drafted
          </span>
          <button
            className="btn primary"
            disabled={project.clauses.length === 0}
            onClick={() => navigate(`/review/${project.id}`)}
          >
            Review &amp; export →
          </button>
        </div>
      </div>

      <div className="builder-cols">
        {/* LEFT: the contract index */}
        <div className="pane left">
          <h3>Contract index</h3>
          <p className="pane-hint">
            Add clauses from the right, drag ⠿ to reorder, and click a clause to draft it.
          </p>
          {project.clauses.length === 0 ? (
            <div className="index-empty">
              No clauses yet.
              <br />
              Click clauses on the right to build your contract structure.
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd}
            >
              <SortableContext
                items={project.clauses.map((c) => c.id)}
                strategy={verticalListSortingStrategy}
              >
                {project.clauses.map((c, i) => (
                  <SortableClause
                    key={c.id}
                    index={i}
                    clause={c}
                    onOpen={() => setEditingId(c.id)}
                    onRemove={() => removeClause(c.id)}
                  />
                ))}
              </SortableContext>
            </DndContext>
          )}
        </div>

        {/* RIGHT: the clause palette */}
        <div className="pane right">
          <h3>Suggested clauses</h3>
          <p className="pane-hint">For a {contractType.name}.</p>
          {contractType.clauses.map((t) => {
            const added = addedIds.has(t.id);
            return (
              <div
                key={t.id}
                className={`palette-item ${added ? 'added' : ''}`}
                onClick={() => addClause(t.id, t.title)}
                style={{ cursor: added ? 'default' : 'pointer' }}
              >
                <div>
                  <div className="pi-title">{t.title}</div>
                  <div className="pi-desc">{t.description}</div>
                </div>
                <button
                  className="add-btn"
                  disabled={added}
                  title={added ? 'Already added' : 'Add clause'}
                  onClick={(e) => {
                    e.stopPropagation();
                    addClause(t.id, t.title);
                  }}
                >
                  {added ? '✓' : '+'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {editingClause && (
        <ClauseEditor
          contractTypeName={contractType.name}
          clause={editingClause}
          description={editingTemplate?.description ?? ''}
          onSave={saveClause}
          onClose={() => setEditingId(null)}
        />
      )}
    </div>
  );
}
