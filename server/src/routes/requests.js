import { Router } from 'express';
import { db } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const sent = req.query.sent === '1' || req.query.sent === 'true';
    if (sent) {
      const rows = await db.query(
        `SELECT r.id, r.skill_name, r.status, r.created_at,
                u.id AS to_id, u.name AS to_name, u.avatar_url AS to_avatar, u.slug AS to_slug,
                a.id AS agreement_id
         FROM service_requests r
         JOIN users u ON u.id = r.to_user_id
         LEFT JOIN service_agreements a ON a.request_id = r.id
         WHERE r.from_user_id = ?
         ORDER BY r.created_at DESC
         LIMIT 100`,
        [req.userId]
      );
      return res.json({ requests: rows });
    }
    const rows = await db.query(
      `SELECT r.id, r.skill_name, r.status, r.created_at,
              u.id AS from_id, u.name AS from_name, u.avatar_url AS from_avatar
       FROM service_requests r
       JOIN users u ON u.id = r.from_user_id
       WHERE r.to_user_id = ?
       ORDER BY r.created_at DESC
       LIMIT 100`,
      [req.userId]
    );
    res.json({ requests: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { to_user_id, skill_name } = req.body;
    if (!to_user_id || !skill_name?.trim()) {
      return res.status(400).json({ error: 'Utilisateur et compétence requis.' });
    }
    const toId = Number(to_user_id);
    if (toId === req.userId) {
      return res.status(400).json({ error: 'Vous ne pouvez pas vous demander à vous-même.' });
    }
    const [users] = await db.pool.execute('SELECT id FROM users WHERE id = ?', [toId]);
    if (!users.length) {
      return res.status(404).json({ error: 'Utilisateur introuvable.' });
    }
    const [theirSkills] = await db.pool.execute(
      'SELECT 1 FROM user_skills WHERE user_id = ? AND LOWER(TRIM(skill_name)) = LOWER(TRIM(?))',
      [toId, skill_name.trim()]
    );
    if (!theirSkills.length) {
      return res.status(400).json({ error: 'Cet utilisateur n\'a pas cette compétence.' });
    }
    await db.pool.execute(
      'INSERT INTO service_requests (from_user_id, to_user_id, skill_name) VALUES (?, ?, ?)',
      [req.userId, toId, skill_name.trim().slice(0, 120)]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur.' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { action, estimated_hours } = req.body;
    if (!action || !['accept', 'decline'].includes(action)) {
      return res.status(400).json({ error: 'Action accept ou decline requise.' });
    }
    const [rows] = await db.pool.execute(
      'SELECT id, from_user_id, to_user_id, skill_name, status FROM service_requests WHERE id = ?',
      [id]
    );
    const request = rows[0];
    if (!request) return res.status(404).json({ error: 'Demande introuvable.' });
    if (request.to_user_id !== req.userId) {
      return res.status(403).json({ error: 'Seul le destinataire peut accepter ou refuser.' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Cette demande a déjà été traitée.' });
    }
    const newStatus = action === 'accept' ? 'accepted' : 'declined';
    await db.pool.execute('UPDATE service_requests SET status = ? WHERE id = ?', [newStatus, id]);

    if (action === 'accept') {
      const hours = Math.max(0.1, Math.min(999, Number(estimated_hours) || 1));
      await db.pool.execute(
        `INSERT INTO service_agreements (request_id, provider_user_id, client_user_id, skill_name, estimated_hours, status)
         VALUES (?, ?, ?, ?, ?, 'agreed')`,
        [id, request.to_user_id, request.from_user_id, request.skill_name, hours]
      );
      const [accepter] = await db.pool.execute('SELECT name, slug FROM users WHERE id = ?', [request.to_user_id]);
      const accepterName = accepter[0]?.name || 'Quelqu\'un';
      const link = accepter[0]?.slug ? `/${accepter[0].slug}` : '/demandes';
      await db.pool.execute(
        `INSERT INTO notifications (user_id, type, title, body, link) VALUES (?, 'request_accepted', ?, ?, ?)`,
        [request.from_user_id, 'Demande acceptée', `${accepterName} a accepté votre demande : ${request.skill_name}. Convenez des créneaux et du nombre d'heures.`, link]
      );
    }

    res.json({ ok: true, status: newStatus });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur.' });
  }
});

export const requestsRouter = router;
