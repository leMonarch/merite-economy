import { Router } from 'express';
import { db } from '../db.js';

export const apiRouter = Router();

apiRouter.get('/ping', (_, res) => {
  res.json({ message: 'pong' });
});

apiRouter.get('/health', (_, res) => {
  res.json({ ok: true, db: db.connected });
});

apiRouter.get('/example', async (_, res) => {
  try {
    const rows = await db.query('SELECT 1 + 1 AS result');
    res.json({ data: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
