import 'dotenv/config';
import express from 'express';
import path from 'path';
import cors from 'cors';
import { db } from './db.js';
import { apiRouter } from './routes/api.js';
import { authRouter } from './routes/auth.js';
import { usersRouter } from './routes/users.js';
import { offersRouter } from './routes/offers.js';
import { requestsRouter } from './routes/requests.js';
import { uploadRouter } from './routes/upload.js';
import { profileRouter } from './routes/profile.js';
import { notificationsRouter } from './routes/notifications.js';
import { agreementsRouter } from './routes/agreements.js';

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(cors({ origin: process.env.CLIENT_URL ?? 'http://localhost:5173' }));
app.use(express.json());

app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/api/upload', uploadRouter);
app.use('/api/profile', profileRouter);
app.use('/api', apiRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/offers', offersRouter);
app.use('/api/requests', requestsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/agreements', agreementsRouter);

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
