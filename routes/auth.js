import express from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/init.js';
import { signToken, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/signup', async (req, res) => {
  const { name, email, password, sport, level } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  const db = getDb();
  try {
    const existing = await db.execute({ sql: 'SELECT id FROM users WHERE email = ?', args: [email.toLowerCase()] });
    if (existing.rows.length > 0) return res.status(400).json({ error: 'An account with this email already exists.' });
    const hash = await bcrypt.hash(password, 10);
    const result = await db.execute({ sql: 'INSERT INTO users (name, email, password_hash, sport, level) VALUES (?, ?, ?, ?, ?)', args: [name, email.toLowerCase(), hash, sport || '', level || 'Amateur'] });
    const id = Number(result.lastInsertRowid);
    const token = signToken(id, name);
    res.json({ token, user: { id, name, email: email.toLowerCase(), sport: sport||'', level: level||'Amateur' } });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Server error.' }); }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
  const db = getDb();
  try {
    const result = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [email.toLowerCase()] });
    if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid email or password.' });
    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Invalid email or password.' });
    await db.execute({ sql: "UPDATE users SET last_login = datetime('now') WHERE id = ?", args: [user.id] });
    const token = signToken(Number(user.id), user.name);
    res.json({ token, user: { id: Number(user.id), name: user.name, email: user.email, sport: user.sport, level: user.level, created_at: user.created_at } });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Server error.' }); }
});

router.get('/me', requireAuth, async (req, res) => {
  const db = getDb();
  try {
    const result = await db.execute({ sql: 'SELECT id, name, email, sport, level, created_at FROM users WHERE id = ?', args: [req.userId] });
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: result.rows[0] });
  } catch (e) { res.status(500).json({ error: 'Server error.' }); }
});

router.patch('/profile', requireAuth, async (req, res) => {
  const { name, sport, level } = req.body;
  const db = getDb();
  try {
    await db.execute({ sql: 'UPDATE users SET name = ?, sport = ?, level = ? WHERE id = ?', args: [name||'', sport||'', level||'', req.userId] });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: 'Server error.' }); }
});

export default router;
