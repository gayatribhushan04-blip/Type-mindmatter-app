import express from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

const SYS = `You are an expert sport psychologist and mental performance coach working for Mind Matter Performance. You help athletes build mental toughness, focus, resilience, confidence and consistency. Give practical, science-backed, concise advice. Use evidence-based frameworks like self-determination theory, mindfulness, CBT, and positive psychology. Keep responses focused and actionable. No markdown headers or bullet points — use short paragraphs. Speak directly to the athlete.`;

// Rate limit: 20 AI calls per user per hour
const userCallLog = new Map();
function userRateLimit(req, res, next) {
  const now = Date.now();
  const key = req.userId;
  const calls = (userCallLog.get(key) || []).filter(t => now - t < 3600000);
  calls.push(now);
  userCallLog.set(key, calls);
  if (calls.length > 20) return res.status(429).json({ error: 'AI request limit reached. Please wait a bit.' });
  next();
}

router.post('/chat', requireAuth, userRateLimit, async (req, res) => {
  const { messages, system, max_tokens } = req.body;
  if (!messages || !Array.isArray(messages))
    return res.status(400).json({ error: 'messages array required.' });

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: max_tokens || 1000,
        system: system || SYS,
        messages,
      }),
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.error?.message || 'API error' });
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error.' });
  }
});

export default router;
