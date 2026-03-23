import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';
const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function normalizeSlug(input) {
  if (!input || typeof input !== 'string') return '';
  return input
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

router.post('/register', async (req, res) => {
  try {
    const {
      email,
      password,
      name,
      slug: slugInput,
      avatar_url,
      cv_url,
      address_line,
      city,
      postal_code,
      country,
      phone,
      plan,
      skills,
    } = req.body;

    if (!email?.trim() || !password || !name?.trim()) {
      return res.status(400).json({
        error: 'Email, mot de passe et nom sont requis.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: 'Le mot de passe doit faire au moins 8 caractères.',
      });
    }

    const slug = normalizeSlug(slugInput);
    if (!slug) {
      return res.status(400).json({ error: 'Choisissez un slug pour votre page profil (lettres, chiffres, tirets).' });
    }
    if (slug.length < 2) {
      return res.status(400).json({ error: 'Le slug doit faire au moins 2 caractères.' });
    }
    if (slug.length > 100) {
      return res.status(400).json({ error: 'Le slug est trop long.' });
    }
    const reserved = ['inscription', 'connexion', 'offres', 'demandes', 'profil', 'api', 'uploads'];
    if (reserved.includes(slug)) {
      return res.status(400).json({ error: 'Ce slug est réservé.' });
    }

    const [existing] = await db.pool.execute('SELECT id FROM users WHERE slug = ?', [slug]);
    if (existing.length) {
      return res.status(409).json({ error: 'Ce slug est déjà pris.' });
    }

    const planValue = plan === 'paid' ? 'paid' : 'free';
    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    const [result] = await db.pool.execute(
      `INSERT INTO users (email, password_hash, name, slug, avatar_url, cv_url, address_line, city, postal_code, country, phone, plan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        email.trim().toLowerCase(),
        password_hash,
        name.trim(),
        slug,
        avatar_url?.trim() || null,
        cv_url?.trim() || null,
        address_line?.trim() || null,
        city?.trim() || null,
        postal_code?.trim() || null,
        country?.trim() || null,
        phone?.trim() || null,
        planValue,
      ]
    );

    const userId = result.insertId;
    const skillList = Array.isArray(skills) ? skills.filter((s) => s?.trim()) : [];

    for (const skill_name of skillList) {
      await db.query(
        'INSERT INTO user_skills (user_id, skill_name) VALUES (?, ?)',
        [userId, skill_name.trim().slice(0, 120)]
      );
    }

    const [rows] = await db.pool.execute(
      'SELECT id, email, name, slug, avatar_url, plan, role, hours_balance FROM users WHERE id = ?',
      [userId]
    );
    const user = rows[0];
    const token = signToken(user);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        slug: user.slug,
        avatar_url: user.avatar_url,
        plan: user.plan,
        role: user.role,
        hours_balance: Number(user.hours_balance),
      },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Cet email ou ce slug est déjà utilisé.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de l\'inscription.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email et mot de passe requis.' });
    }

    const [rows] = await db.pool.execute(
      'SELECT id, email, password_hash, name, slug, avatar_url, plan, role, hours_balance FROM users WHERE email = ?',
      [email.trim().toLowerCase()]
    );

    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        slug: user.slug,
        avatar_url: user.avatar_url,
        plan: user.plan,
        role: user.role,
        hours_balance: Number(user.hours_balance),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la connexion.' });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.pool.execute(
      `SELECT id, email, name, slug, avatar_url, cv_url, address_line, city, postal_code, country, phone, plan, role, hours_balance, moderator_hours_balance, created_at
       FROM users WHERE id = ?`,
      [req.userId]
    );
    const user = rows[0];
    if (!user) {
      return res.status(404).json({ error: 'Utilisateur non trouvé.' });
    }

    const skills = await db.query('SELECT skill_name FROM user_skills WHERE user_id = ? ORDER BY skill_name', [req.userId]);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        slug: user.slug,
        avatar_url: user.avatar_url,
        cv_url: user.cv_url,
        address_line: user.address_line,
        city: user.city,
        postal_code: user.postal_code,
        country: user.country,
        phone: user.phone,
        plan: user.plan,
        role: user.role,
        hours_balance: Number(user.hours_balance),
        moderator_hours_balance: Number(user.moderator_hours_balance),
        created_at: user.created_at,
        skills: skills.map((s) => s.skill_name),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

router.patch('/me', authMiddleware, async (req, res) => {
  try {
    const {
      name,
      slug: slugInput,
      avatar_url,
      cv_url,
      address_line,
      city,
      postal_code,
      country,
      phone,
      skills,
    } = req.body;

    const updates = [];
    const values = [];

    if (name !== undefined) {
      if (!String(name).trim()) return res.status(400).json({ error: 'Le nom ne peut pas être vide.' });
      updates.push('name = ?');
      values.push(name.trim());
    }
    if (avatar_url !== undefined) {
      updates.push('avatar_url = ?');
      values.push(avatar_url?.trim() || null);
    }
    if (cv_url !== undefined) {
      updates.push('cv_url = ?');
      values.push(cv_url?.trim() || null);
    }
    if (address_line !== undefined) {
      updates.push('address_line = ?');
      values.push(address_line?.trim() || null);
    }
    if (city !== undefined) {
      updates.push('city = ?');
      values.push(city?.trim() || null);
    }
    if (postal_code !== undefined) {
      updates.push('postal_code = ?');
      values.push(postal_code?.trim() || null);
    }
    if (country !== undefined) {
      updates.push('country = ?');
      values.push(country?.trim() || null);
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      values.push(phone?.trim() || null);
    }
    if (slugInput !== undefined) {
      const slug = normalizeSlug(slugInput);
      if (!slug) return res.status(400).json({ error: 'Slug invalide.' });
      if (slug.length < 2) return res.status(400).json({ error: 'Le slug doit faire au moins 2 caractères.' });
      const reserved = ['inscription', 'connexion', 'offres', 'demandes', 'profil', 'api', 'uploads', 'edit'];
      if (reserved.includes(slug)) return res.status(400).json({ error: 'Ce slug est réservé.' });
      const [existing] = await db.pool.execute('SELECT id FROM users WHERE slug = ? AND id != ?', [slug, req.userId]);
      if (existing.length) return res.status(409).json({ error: 'Ce slug est déjà pris.' });
      updates.push('slug = ?');
      values.push(slug);
    }

    if (updates.length) {
      values.push(req.userId);
      await db.pool.execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
    }

    if (skills !== undefined) {
      const skillList = Array.isArray(skills) ? skills.filter((s) => s?.trim()) : [];
      await db.pool.execute('DELETE FROM user_skills WHERE user_id = ?', [req.userId]);
      for (const skill_name of skillList) {
        await db.query('INSERT INTO user_skills (user_id, skill_name) VALUES (?, ?)', [req.userId, skill_name.trim().slice(0, 120)]);
      }
    }

    const [rows] = await db.pool.execute(
      'SELECT id, email, name, slug, avatar_url, plan, role, hours_balance FROM users WHERE id = ?',
      [req.userId]
    );
    const user = rows[0];
    res.json({ user: { id: user.id, email: user.email, name: user.name, slug: user.slug, avatar_url: user.avatar_url, plan: user.plan, role: user.role, hours_balance: Number(user.hours_balance) } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

export const authRouter = router;
