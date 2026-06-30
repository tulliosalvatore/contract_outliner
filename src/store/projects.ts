import type { Project } from '../types';

// Plain localStorage-backed persistence. Each project is a self-contained
// draft so a counsel can close the tab and resume later.

const KEY = 'contract-outliner.projects.v1';

function readAll(): Project[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Project[]) : [];
  } catch {
    return [];
  }
}

function writeAll(projects: Project[]): void {
  localStorage.setItem(KEY, JSON.stringify(projects));
}

export function listProjects(): Project[] {
  return readAll().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getProject(id: string): Project | undefined {
  return readAll().find((p) => p.id === id);
}

export function saveProject(project: Project): void {
  const all = readAll();
  const idx = all.findIndex((p) => p.id === project.id);
  const next = { ...project, updatedAt: Date.now() };
  if (idx >= 0) all[idx] = next;
  else all.push(next);
  writeAll(all);
}

export function deleteProject(id: string): void {
  writeAll(readAll().filter((p) => p.id !== id));
}

export function createProject(
  contractTypeId: string,
  contractTypeName: string,
): Project {
  const now = Date.now();
  const project: Project = {
    id: `proj_${now}_${Math.random().toString(36).slice(2, 8)}`,
    contractTypeId,
    contractTypeName,
    title: `${contractTypeName} (draft)`,
    clauses: [],
    chat: [],
    createdAt: now,
    updatedAt: now,
  };
  saveProject(project);
  return project;
}
