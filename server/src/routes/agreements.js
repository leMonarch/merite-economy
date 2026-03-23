import { Router } from 'express';
import { db } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT a.id, a.offer_id, a.request_id, a.skill_name, a.estimated_hours, a.status,
              a.scheduled_at, a.started_at, a.ended_at, a.hours_actual, a.created_at,
              p.id AS provider_id, p.name AS provider_name, p.slug AS provider_slug,
              c.id AS client_id, c.name AS client_name, c.slug AS client_slug
       FROM service_agreements a
       JOIN users p ON p.id = a.provider_user_id
       JOIN users c ON c.id = a.client_user_id
       WHERE a.provider_user_id = ? OR a.client_user_id = ?
       ORDER BY a.created_at DESC
       LIMIT 100`,
      [req.userId, req.userId]
    );
    const withOther = rows.map((r) => {
      const isProvider = r.provider_id === req.userId;
      return {
        id: r.id,
        offer_id: r.offer_id,
        request_id: r.request_id,
        skill_name: r.skill_name,
        estimated_hours: Number(r.estimated_hours),
        status: r.status,
        scheduled_at: r.scheduled_at,
        started_at: r.started_at,
        ended_at: r.ended_at,
        hours_actual: r.hours_actual != null ? Number(r.hours_actual) : null,
        created_at: r.created_at,
        other_id: isProvider ? r.client_id : r.provider_id,
        other_name: isProvider ? r.client_name : r.provider_name,
        other_slug: isProvider ? r.client_slug : r.provider_slug,
        i_am_provider: isProvider,
      };
    });
    res.json({ agreements: withOther });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await db.pool.execute(
      `SELECT a.id, a.offer_id, a.request_id, a.skill_name, a.estimated_hours, a.status,
              a.scheduled_at, a.started_at, a.ended_at, a.hours_actual, a.created_at,
              a.provider_user_id, a.client_user_id,
              p.name AS provider_name, p.slug AS provider_slug,
              c.name AS client_name, c.slug AS client_slug
       FROM service_agreements a
       JOIN users p ON p.id = a.provider_user_id
       JOIN users c ON c.id = a.client_user_id
       WHERE a.id = ?`,
      [id]
    );
    const a = rows[0];
    if (!a) return res.status(404).json({ error: 'Accord introuvable.' });
    if (a.provider_user_id !== req.userId && a.client_user_id !== req.userId) {
      return res.status(403).json({ error: 'Accès refusé.' });
    }
    const isProvider = a.provider_user_id === req.userId;
    res.json({
      agreement: {
        id: a.id,
        offer_id: a.offer_id,
        request_id: a.request_id,
        skill_name: a.skill_name,
        estimated_hours: Number(a.estimated_hours),
        status: a.status,
        scheduled_at: a.scheduled_at,
        started_at: a.started_at,
        ended_at: a.ended_at,
        hours_actual: a.hours_actual != null ? Number(a.hours_actual) : null,
        created_at: a.created_at,
        provider_user_id: a.provider_user_id,
        client_user_id: a.client_user_id,
        provider_name: a.provider_name,
        provider_slug: a.provider_slug,
        client_name: a.client_name,
        client_slug: a.client_slug,
        i_am_provider: isProvider,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur.' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { scheduled_at, status, started_at, ended_at, hours_actual } = req.body;
    const [rows] = await db.pool.execute(
      'SELECT id, provider_user_id, client_user_id, status FROM service_agreements WHERE id = ?',
      [id]
    );
    const a = rows[0];
    if (!a) return res.status(404).json({ error: 'Accord introuvable.' });
    if (a.provider_user_id !== req.userId && a.client_user_id !== req.userId) {
      return res.status(403).json({ error: 'Accès refusé.' });
    }

    const updates = [];
    const values = [];
    if (scheduled_at !== undefined) {
      updates.push('scheduled_at = ?');
      values.push(scheduled_at ? new Date(scheduled_at) : null);
    }
    if (status !== undefined) {
      if (!['agreed', 'in_progress', 'completed'].includes(status)) {
        return res.status(400).json({ error: 'Statut invalide.' });
      }
      updates.push('status = ?');
      values.push(status);
      if (status === 'in_progress' && started_at !== undefined) {
        updates.push('started_at = ?');
        values.push(new Date(started_at));
      } else if (status === 'in_progress') {
        updates.push('started_at = COALESCE(started_at, NOW())');
      }
      if (status === 'completed') {
        updates.push('ended_at = COALESCE(ended_at, NOW())');
        if (hours_actual !== undefined) {
          updates.push('hours_actual = ?');
          values.push(Math.max(0, Number(hours_actual)));
        }
      }
    }
    if (ended_at !== undefined && !updates.some((u) => u.startsWith('ended_at'))) {
      updates.push('ended_at = ?');
      values.push(ended_at ? new Date(ended_at) : null);
    }
    if (hours_actual !== undefined && !updates.some((u) => u.startsWith('hours_actual'))) {
      updates.push('hours_actual = ?');
      values.push(Math.max(0, Number(hours_actual)));
    }
    if (updates.length === 0) {
      return res.json({ ok: true });
    }
    values.push(id);
    await db.pool.execute(
      `UPDATE service_agreements SET ${updates.join(', ')} WHERE id = ?`,
      values
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur.' });
  }
});

router.post('/:id/rate', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { rating, comment } = req.body;
    const r = Math.min(5, Math.max(1, Number(rating) || 5));
    const [rows] = await db.pool.execute(
      'SELECT id, provider_user_id, client_user_id, status FROM service_agreements WHERE id = ?',
      [id]
    );
    const a = rows[0];
    if (!a) return res.status(404).json({ error: 'Accord introuvable.' });
    if (a.status !== 'completed') {
      return res.status(400).json({ error: 'Vous ne pouvez noter qu\'un accord terminé.' });
    }
    const isClient = a.client_user_id === req.userId;
    const ratedUserId = isClient ? a.provider_user_id : a.client_user_id;
    const [existing] = await db.pool.execute(
      'SELECT id FROM satisfaction_ratings WHERE agreement_id = ? AND rater_user_id = ?',
      [id, req.userId]
    );
    if (existing.length) {
      return res.status(400).json({ error: 'Vous avez déjà noté cet accord.' });
    }
    await db.pool.execute(
      'INSERT INTO satisfaction_ratings (agreement_id, rater_user_id, rated_user_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
      [id, req.userId, ratedUserId, r, comment?.trim()?.slice(0, 1000) || null]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur.' });
  }
});

export const agreementsRouter = router;
