import { Hono } from 'hono';

const app = new Hono();

app.on(['GET', 'POST'], '/*', (c) => c.get('auth').handler(c.req.raw));

export default app;
