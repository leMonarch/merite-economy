import { Router } from 'express';
import { db } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

async function getUserSkills(userId) {
  const rows = await db.query('SELECT skill_name FROM user_skills WHERE user_id = ? ORDER BY skill_name', [userId]);
  return rows.map((r) => r.skill_name);
}

router.get('/', async (req, res) => {
  try {
    const { q, skill } = req.query;
    const me = req.userId;

    if (skill?.trim()) {
      const users = await db.query(
        `SELECT u.id, u.name, u.avatar_url, u.city, u.country
         FROM users u
         INNER JOIN user_skills s ON s.user_id = u.id
         WHERE u.id != ? AND LOWER(TRIM(s.skill_name)) LIKE LOWER(?)
         GROUP BY u.id
         LIMIT 50`,
        [me, `%${String(skill).trim()}%`]
      );
      const withSkills = await Promise.all(
        users.map(async (u) => ({ ...u, skills: await getUserSkills(u.id) }))
      );
      return res.json({ users: withSkills });
    }

    if (q?.trim()) {
      const term = `%${String(q).trim()}%`;
      const users = await db.query(
        `SELECT id, name, avatar_url, city, country FROM users
         WHERE id != ? AND (name LIKE ? OR email LIKE ?)
         LIMIT 30`,
        [me, term, term]
      );
      const withSkills = await Promise.all(
        users.map(async (u) => ({ ...u, skills: await getUserSkills(u.id) }))
      );
      return res.json({ users: withSkills });
    }

    return res.json({ users: [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur recherche.' });
  }
});

export const usersRouter = router;
