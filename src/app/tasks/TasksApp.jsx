'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

const TOKEN_KEY = 'tasks.apiToken';

function authHeaders(token) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  return headers;
}

export function TasksApp() {
  const [token, setToken] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [needsToken, setNeedsToken] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState('open');

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : '';
    if (stored) setToken(stored);
  }, []);

  const load = useCallback(async (authToken) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/tasks', { headers: authHeaders(authToken) });
      if (res.status === 401) {
        setNeedsToken(true);
        setTasks([]);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setTasks(data.tasks || []);
      setNeedsToken(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(token);
  }, [load, token]);

  async function addTask(e) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setDraft('');
    const optimistic = {
      id: `tmp-${Date.now()}`,
      title,
      notes: '',
      due: null,
      done: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setTasks((prev) => [optimistic, ...prev]);
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ title }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setTasks((prev) => prev.map((t) => (t.id === optimistic.id ? data.task : t)));
    } catch (e) {
      setTasks((prev) => prev.filter((t) => t.id !== optimistic.id));
      setError(e.message);
    }
  }

  async function toggleDone(task) {
    const next = { ...task, done: !task.done };
    setTasks((prev) => prev.map((t) => (t.id === task.id ? next : t)));
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ done: next.done }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (e) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
      setError(e.message);
    }
  }

  async function removeTask(task) {
    const prev = tasks;
    setTasks((p) => p.filter((t) => t.id !== task.id));
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'DELETE',
        headers: authHeaders(token),
      });
      if (!res.ok && res.status !== 204) throw new Error(`HTTP ${res.status}`);
    } catch (e) {
      setTasks(prev);
      setError(e.message);
    }
  }

  function saveToken(e) {
    e.preventDefault();
    const t = tokenInput.trim();
    localStorage.setItem(TOKEN_KEY, t);
    setToken(t);
    setTokenInput('');
  }

  function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setNeedsToken(true);
  }

  const visible = useMemo(() => {
    if (filter === 'open') return tasks.filter((t) => !t.done);
    if (filter === 'done') return tasks.filter((t) => t.done);
    return tasks;
  }, [tasks, filter]);

  const openCount = tasks.filter((t) => !t.done).length;

  if (needsToken) {
    return (
      <main className="min-h-screen bg-neutral-950 text-neutral-100 px-5 pt-[max(env(safe-area-inset-top),1.5rem)] pb-8">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-semibold mb-2">Tarefas</h1>
          <p className="text-neutral-400 text-sm mb-6">
            Cole o token de API para acessar suas tarefas.
          </p>
          <form onSubmit={saveToken} className="space-y-3">
            <input
              type="password"
              autoComplete="off"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="API token"
              className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-4 py-3 text-base focus:outline-none focus:border-neutral-600"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-white text-neutral-900 font-medium py-3 active:opacity-80"
            >
              Entrar
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 px-5 pt-[max(env(safe-area-inset-top),1.5rem)] pb-[max(env(safe-area-inset-bottom),2rem)]">
      <div className="max-w-md mx-auto">
        <header className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-2xl font-semibold leading-tight">Tarefas</h1>
            <p className="text-xs text-neutral-500 mt-0.5">
              {openCount} aberta{openCount === 1 ? '' : 's'}
            </p>
          </div>
          <button
            onClick={clearToken}
            className="text-xs text-neutral-500 active:text-neutral-300"
          >
            Sair
          </button>
        </header>

        <form onSubmit={addTask} className="mb-4 flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Nova tarefa"
            enterKeyHint="done"
            className="flex-1 rounded-xl bg-neutral-900 border border-neutral-800 px-4 py-3 text-base focus:outline-none focus:border-neutral-600"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="rounded-xl bg-white text-neutral-900 font-medium px-4 disabled:opacity-40 active:opacity-80"
          >
            Add
          </button>
        </form>

        <div className="flex gap-1 mb-4 text-sm">
          {[
            ['open', 'Abertas'],
            ['done', 'Feitas'],
            ['all', 'Todas'],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`flex-1 rounded-lg py-2 ${
                filter === key
                  ? 'bg-neutral-800 text-neutral-100'
                  : 'text-neutral-500 active:text-neutral-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-3 rounded-lg bg-red-950 border border-red-900 text-red-300 text-sm px-3 py-2">
            {error}
          </div>
        )}

        {loading && tasks.length === 0 ? (
          <p className="text-neutral-500 text-sm">Carregando…</p>
        ) : visible.length === 0 ? (
          <p className="text-neutral-500 text-sm">Nada por aqui.</p>
        ) : (
          <ul className="space-y-2">
            {visible.map((task) => (
              <li
                key={task.id}
                className="flex items-start gap-3 rounded-xl bg-neutral-900 border border-neutral-800 px-3 py-3"
              >
                <button
                  onClick={() => toggleDone(task)}
                  aria-label={task.done ? 'Marcar como aberta' : 'Concluir'}
                  className={`mt-0.5 h-6 w-6 shrink-0 rounded-full border ${
                    task.done
                      ? 'bg-emerald-500 border-emerald-500 text-neutral-950'
                      : 'border-neutral-600'
                  } flex items-center justify-center text-xs`}
                >
                  {task.done ? '✓' : ''}
                </button>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-base leading-snug ${
                      task.done ? 'line-through text-neutral-500' : ''
                    }`}
                  >
                    {task.title}
                  </p>
                  {task.notes && (
                    <p className="text-xs text-neutral-500 mt-0.5">{task.notes}</p>
                  )}
                  {task.due && (
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Para {new Date(task.due).toLocaleDateString('pt-BR')}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => removeTask(task)}
                  aria-label="Apagar"
                  className="text-neutral-600 active:text-red-400 px-2 text-lg leading-none"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
