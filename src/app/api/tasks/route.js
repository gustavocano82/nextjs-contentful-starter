import { isAuthorized, unauthorized } from '../../../lib/auth.js';
import { listTasks, createTask } from '../../../lib/tasks.js';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!isAuthorized(request)) return unauthorized();
  const { searchParams } = new URL(request.url);
  const includeDone = searchParams.get('done') !== 'false';
  const tasks = await listTasks({ includeDone });
  return Response.json({ tasks });
}

export async function POST(request) {
  if (!isAuthorized(request)) return unauthorized();
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'invalid json' }, { status: 400 });
  }
  if (!body?.title || typeof body.title !== 'string') {
    return Response.json({ error: 'title is required' }, { status: 400 });
  }
  const task = await createTask({
    title: body.title,
    notes: body.notes,
    due: body.due,
  });
  return Response.json({ task }, { status: 201 });
}
