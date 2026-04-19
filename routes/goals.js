import express from 'express';
import { getDb } from '../db/init.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const db = getDb();
  try {
    const result = await db.execute({ sql: 'SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC', args: [req.userId] });
    res.json({ goals: result.rows });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/', async (req, res) => {
  const { name, category, target_days, priority, why } = req.body;
  if (!name) return res.status(400).json({ error: 'Goal name is required.' });
  const db = getDb();
  try {
    const result = await db.execute({ sql: 'INSERT INTO goals (user_id, name, category, target_days, priority, why) VALUES (?, ?, ?, ?, ?, ?)', args: [req.userId, name, category||'mental', target_days||30, priority||'Medium', why||''] });
    const goal = await db.execute({ sql: 'SELECT * FROM goals WHERE id = ?', args: [result.lastInsertRowid] });
    res.json({ goal: goal.rows[0] });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

router.patch('/:id', async (req, res) => {
  const { progress, done_today, completed, name, category, priority } = req.body;
  const db = getDb();
  try {
    const existing = await db.execute({ sql: 'SELECT * FROM goals WHERE id = ? AND user_id = ?', args: [req.params.id, req.userId] });
    if (existing.rows.length === 0) return res.status(404).json({ error: 'Goal not found.' });
    const g = existing.rows[0];
    await db.execute({ sql: "UPDATE goals SET progress=?, done_today=?, completed=?, name=?, category=?, priority=?, updated_at=datetime('now') WHERE id=? AND user_id=?", args: [progress??g.progress, done_today??g.done_today, completed??g.completed, name??g.name, category??g.category, priority??g.priority, req.params.id, req.userId] });
    const updated = await db.execute({ sql: 'SELECT * FROM goals WHERE id = ?', args: [req.params.id] });
    res.json({ goal: updated.rows[0] });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

router.delete('/:id', async (req, res) => {
  const db = getDb();
  try {
    await db.execute({ sql: 'DELETE FROM goals WHERE id = ? AND user_id = ?', args: [req.params.id, req.userId] });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

export default router;
