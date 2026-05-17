import { Hono } from 'hono';
import { createAuth } from './auth.js';
import authRoutes from './routes/auth.js';
import messagesRoutes from './routes/messages.js';
import indexPage from './pages/index.js';

const app = new Hono();

app.use('*', async (c, next) => {
  c.set('auth', await createAuth(c.env));
  await next();
});

app.route('/api/auth', authRoutes);
app.route('/messages', messagesRoutes);
app.route('/', indexPage);

export default app;
