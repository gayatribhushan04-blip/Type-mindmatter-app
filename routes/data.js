import express from 'express';
import { getDb } from '../db/init.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

// STREAKS
router.get('/streaks', async (req, res) => {
  const db = getDb();
  try {
    const month = new Date().toISOString().slice(0, 7);
    const monthRows = await db.execute({ sql: "SELECT date FROM streaks WHERE user_id = ? AND date LIKE ?", args: [req.userId, month + '%'] });
    const allRows = await db.execute({ sql: "SELECT date FROM streaks WHERE user_id = ? ORDER BY date DESC", args: [req.userId] });
    let current = 0, best = 0, temp = 0;
    let prevDate = null;
    for (const row of allRows.rows) {
      const d = new Date(row.date);
      if (!prevDate) { temp = 1; }
      else { const diff = (prevDate - d) / 86400000; if (diff === 1) temp++; else { if (temp > best) best = temp; temp = 1; } }
      prevDate = d;
    }
    if (temp > best) best = temp;
    const today = new Date().toISOString().slice(0, 10);
    const todayRow = await db.execute({ sql: 'SELECT id FROM streaks WHERE user_id = ? AND date = ?', args: [req.userId, today] });
    current = todayRow.rows.length > 0 ? temp : Math.max(0, temp - 1);
    res.json({ dates: monthRows.rows.map(r => r.date), current, best });
  } catch(e) { console.error(e); res.status(500).json({ error: 'Server error.' }); }
});

router.post('/streaks', async (req, res) => {
  const db = getDb();
  try {
    const today = new Date().toISOString().slice(0, 10);
    await db.execute({ sql: 'INSERT OR IGNORE INTO streaks (user_id, date) VALUES (?, ?)', args: [req.userId, today] });
    res.json({ success: true, date: today });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

// CHECKINS
router.get('/checkins', async (req, res) => {
  const db = getDb();
  try {
    const result = await db.execute({ sql: 'SELECT * FROM checkins WHERE user_id = ? ORDER BY date DESC LIMIT 30', args: [req.userId] });
    res.json({ checkins: result.rows });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/checkins', async (req, res) => {
  const { focus, motivation, recovery, confidence, stress, sleep, notes, ai_insight } = req.body;
  const today = new Date().toISOString().slice(0, 10);
  const db = getDb();
  try {
    await db.execute({ sql: `INSERT INTO checkins (user_id, date, focus, motivation, recovery, confidence, stress, sleep, notes, ai_insight) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, date) DO UPDATE SET focus=excluded.focus, motivation=excluded.motivation, recovery=excluded.recovery, confidence=excluded.confidence, stress=excluded.stress, sleep=excluded.sleep, notes=excluded.notes, ai_insight=excluded.ai_insight`, args: [req.userId, today, focus, motivation, recovery, confidence, stress, sleep, notes||'', ai_insight||''] });
    await db.execute({ sql: 'INSERT OR IGNORE INTO streaks (user_id, date) VALUES (?, ?)', args: [req.userId, today] });
    res.json({ success: true });
  } catch(e) { console.error(e); res.status(500).json({ error: 'Server error.' }); }
});

// JOURNAL
router.get('/journal', async (req, res) => {
  const db = getDb();
  try {
    const result = await db.execute({ sql: 'SELECT * FROM journal_entries WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', args: [req.userId] });
    res.json({ entries: result.rows });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/journal', async (req, res) => {
  const { entry_type, mood, what_happened, what_learned, intention, tags, ai_insight } = req.body;
  if (!what_happened) return res.status(400).json({ error: 'Entry content is required.' });
  const db = getDb();
  try {
    const result = await db.execute({ sql: 'INSERT INTO journal_entries (user_id, entry_type, mood, what_happened, what_learned, intention, tags, ai_insight) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', args: [req.userId, entry_type||'Free write', mood||'Focused', what_happened, what_learned||'', intention||'', JSON.stringify(tags||[]), ai_insight||''] });
    res.json({ id: Number(result.lastInsertRowid) });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

router.delete('/journal/:id', async (req, res) => {
  const db = getDb();
  try {
    await db.execute({ sql: 'DELETE FROM journal_entries WHERE id = ? AND user_id = ?', args: [req.params.id, req.userId] });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

// CHAT
router.get('/chat', async (req, res) => {
  const db = getDb();
  try {
    const result = await db.execute({ sql: 'SELECT role, content, created_at FROM chat_messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 40', args: [req.userId] });
    res.json({ messages: result.rows.reverse() });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/chat', async (req, res) => {
  const { role, content } = req.body;
  if (!role || !content) return res.status(400).json({ error: 'role and content required.' });
  const db = getDb();
  try {
    await db.execute({ sql: 'INSERT INTO chat_messages (user_id, role, content) VALUES (?, ?, ?)', args: [req.userId, role, content] });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

// ANALYTICS
router.get('/analytics', async (req, res) => {
  const db = getDb();
  try {
    const checkins = await db.execute({ sql: 'SELECT * FROM checkins WHERE user_id = ? ORDER BY date DESC LIMIT 8', args: [req.userId] });
    const goals = await db.execute({ sql: 'SELECT category, AVG(progress) as avg_progress FROM goals WHERE user_id = ? GROUP BY category', args: [req.userId] });
    const journalCount = await db.execute({ sql: 'SELECT COUNT(*) as count FROM journal_entries WHERE user_id = ?', args: [req.userId] });
    const streakCount = await db.execute({ sql: 'SELECT COUNT(*) as count FROM streaks WHERE user_id = ?', args: [req.userId] });
    res.json({ checkins: checkins.rows, goals: goals.rows, journalCount: journalCount.rows[0].count, totalDays: streakCount.rows[0].count });
  } catch(e) { res.status(500).json({ error: 'Server error.' }); }
});

export default router;
