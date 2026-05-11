import { isAuthorized, unauthorized } from '../../../../lib/auth.js';
import { updateTask, deleteTask } from '../../../../lib/tasks.js';

export const dynamic = 'force-dynamic';

export async function PATCH(request, { params }) {
  if (!isAuthorized(request)) return unauthorized();
  const { id } = await params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'invalid json' }, { status: 400 });
  }
  const updated = await updateTask(id, body || {});
  if (!updated) return Response.json({ error: 'not found' }, { status: 404 });
  return Response.json({ task: updated });
}

export async function DELETE(request, { params }) {
  if (!isAuthorized(request)) return unauthorized();
  const { id } = await params;
  const ok = await deleteTask(id);
  if (!ok) return Response.json({ error: 'not found' }, { status: 404 });
  return new Response(null, { status: 204 });
}
