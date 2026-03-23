import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();
const avatarsDir = path.join(process.cwd(), 'uploads', 'avatars');
const cvsDir = path.join(process.cwd(), 'uploads', 'cvs');

[avatarsDir, cvsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext.toLowerCase()) ? ext : '.jpg';
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExt}`);
  },
});

const cvStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, cvsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.pdf';
    const safeExt = ['.pdf', '.doc', '.docx'].includes(ext.toLowerCase()) ? ext : '.pdf';
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExt}`);
  },
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    cb(null, /^image\/(jpeg|png|gif|webp)$/i.test(file.mimetype));
  },
});

const uploadCv = multer({
  storage: cvStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/i.test(file.mimetype);
    cb(null, ok);
  },
});

router.post('/avatar', uploadAvatar.single('avatar'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier image envoyé.' });
  res.json({ url: `/uploads/avatars/${req.file.filename}` });
});

router.post('/cv', uploadCv.single('cv'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier CV envoyé. Utilisez un PDF ou un document Word (.doc, .docx).' });
  res.json({ url: `/uploads/cvs/${req.file.filename}` });
});

export const uploadRouter = router;
