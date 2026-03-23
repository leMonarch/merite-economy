import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

router.get('/:slug', async (req, res) => {
  try {
    const slug = (req.params.slug || '').trim().toLowerCase();
    if (!slug) {
      return res.status(400).json({ error: 'Slug requis.' });
    }

    const [rows] = await db.pool.execute(
      `SELECT id, name, slug, avatar_url, cv_url, address_line, city, postal_code, country, phone
       FROM users WHERE slug = ?`,
      [slug]
    );
    const user = rows[0];
    if (!user) {
      return res.status(404).json({ error: 'Profil non trouvé.' });
    }

    const skills = await db.query(
      'SELECT skill_name FROM user_skills WHERE user_id = ? ORDER BY skill_name',
      [user.id]
    );

    res.json({
      profile: {
        id: user.id,
        name: user.name,
        slug: user.slug,
        avatar_url: user.avatar_url,
        cv_url: user.cv_url,
        address_line: user.address_line,
        phone: user.phone,
        city: user.city,
        postal_code: user.postal_code,
        country: user.country,
        skills: skills.map((s) => s.skill_name),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

export const profileRouter = router;
