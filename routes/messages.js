import { Hono } from 'hono';

const app = new Hono();

app.post('/', async (c) => {
  const session = await c.get('auth').api.getSession({ headers: c.req.raw.headers });
  if (!session || !session.user) return c.text('Unauthorized', 401);
  const form = await c.req.parseBody();
  const text = String(form.text || '').slice(0, 280).trim();
  if (text) {
    await c.env.DB.prepare('INSERT INTO messages (user_id, text) VALUES (?, ?)')
      .bind(session.user.id, text).run();
  }
  return c.json({ ok: true, userId: session.user.id });
});

app.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT id, user_id, text, created_at FROM messages ORDER BY id DESC LIMIT 20'
  ).all();
  return c.json({ messages: results });
});

export default app;
