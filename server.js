import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './db/init.js';
import authRoutes from './routes/auth.js';
import dataRoutes from './routes/data.js';
import goalsRoutes from './routes/goals.js';
import aiRoutes from './routes/ai.js';

dotenv.config();

if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ERROR: ANTHROPIC_API_KEY not set in .env');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*' }));
app.use(express.json());
app.use(express.static('public'));

// Simple rate limit
const ipLog = new Map();
app.use((req, res, next) => {
  if (!req.path.startsWith('/api')) return next();
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const now = Date.now();
  const calls = (ipLog.get(ip) || []).filter(t => now - t < 60000);
  calls.push(now);
  ipLog.set(ip, calls);
  if (calls.length > 100) return res.status(429).json({ error: 'Too many requests.' });
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/goals', goalsRoutes);
app.use('/api/data', dataRoutes);
app.use('/api/ai', aiRoutes);
app.get('/api/health', (req, res) => res.json({ status: 'ok', version: '2.0.0' }));
app.get('*', (req, res) => res.sendFile('index.html', { root: 'public' }));

// Init DB then start
initDb().then(() => {
  app.listen(PORT, () => console.log(`Mind Matter Performance v2 running on http://localhost:${PORT}`));
}).catch(err => {
  console.error('Failed to init database:', err);
  process.exit(1);
});
