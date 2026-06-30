import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ClauseInstance } from '../types';

interface Props {
  index: number;
  clause: ClauseInstance;
  onOpen: () => void;
  onRemove: () => void;
}

const statusLabel = (c: ClauseInstance): { text: string; done: boolean } => {
  if (c.source === 'empty' || !c.body.trim())
    return { text: 'Not drafted yet', done: false };
  if (c.source === 'guided') return { text: 'Drafted (guided)', done: true };
  return { text: 'Drafted (manual)', done: true };
};

export default function SortableClause({ index, clause, onOpen, onRemove }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: clause.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const status = statusLabel(clause);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`index-item ${isDragging ? 'dragging' : ''}`}
    >
      <span className="drag-handle" {...attributes} {...listeners} title="Drag to reorder">
        ⠿
      </span>
      <span className="num">{index + 1}</span>
      <div className="ii-main" onClick={onOpen} style={{ cursor: 'pointer' }}>
        <div className="ii-title">{clause.title}</div>
        <div className={`ii-status ${status.done ? 'done' : ''}`}>{status.text}</div>
      </div>
      <div className="ii-actions">
        <button className="btn sm" onClick={onOpen}>
          {status.done ? 'Edit' : 'Draft'}
        </button>
        <button className="btn sm danger" onClick={onRemove} title="Remove clause">
          ×
        </button>
      </div>
    </div>
  );
}
