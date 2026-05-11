import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_FILE = path.join(process.cwd(), 'data', 'tasks.json');

async function readAll() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeAll(tasks) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(tasks, null, 2) + '\n', 'utf8');
}

export async function listTasks({ includeDone = true } = {}) {
  const tasks = await readAll();
  return includeDone ? tasks : tasks.filter((t) => !t.done);
}

export async function createTask({ title, notes, due }) {
  if (!title || typeof title !== 'string') {
    throw new Error('title is required');
  }
  const tasks = await readAll();
  const task = {
    id: crypto.randomUUID(),
    title: title.trim(),
    notes: notes?.trim() || '',
    due: due || null,
    done: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  tasks.unshift(task);
  await writeAll(tasks);
  return task;
}

export async function updateTask(id, patch) {
  const tasks = await readAll();
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  const allowed = ['title', 'notes', 'due', 'done'];
  const next = { ...tasks[idx] };
  for (const key of allowed) {
    if (key in patch) next[key] = patch[key];
  }
  next.updatedAt = new Date().toISOString();
  tasks[idx] = next;
  await writeAll(tasks);
  return next;
}

export async function deleteTask(id) {
  const tasks = await readAll();
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  tasks.splice(idx, 1);
  await writeAll(tasks);
  return true;
}
