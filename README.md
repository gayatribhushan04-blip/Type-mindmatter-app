# Mind Matter Performance v2 — with User Accounts

Full-stack athlete mental performance app with user authentication, persistent data, and AI coaching powered by Claude.

## What's included
- User signup / login (JWT auth, bcrypt password hashing)
- Per-user goals, streaks, check-ins, journal entries, and AI chat history — all saved to a SQLite database
- Secure AI proxy (your Anthropic API key never exposed to the browser)
- Rate limiting per user and per IP
- Fully branded with Mind Matter Performance identity

## Project structure
```
mindmatter-v2/
├── server.js              ← Express server (auth + API proxy + static files)
├── package.json
├── .env.example           ← Copy to .env and fill in
├── .gitignore
├── db/
│   └── init.js            ← SQLite schema + connection
├── middleware/
│   └── auth.js            ← JWT middleware
├── routes/
│   ├── auth.js            ← Signup, login, profile
│   ├── goals.js           ← Goals CRUD
│   ├── data.js            ← Streaks, check-ins, journal, chat, analytics
│   └── ai.js              ← Anthropic API proxy
└── public/
    ├── index.html         ← Full frontend app
    └── logo.png           ← Brand logo
```

## Local setup

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment
```bash
cp .env.example .env
```
Edit `.env`:
```
ANTHROPIC_API_KEY=sk-ant-your-key-here
JWT_SECRET=generate-a-long-random-string-here
```
Generate a JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Run
```bash
npm start
```
Open http://localhost:3000 — create an account and you're live!

---

## Deploy to Render (recommended, free tier)

1. Push this folder to a GitHub repo
2. Go to **render.com** → New Web Service → connect repo
3. Settings:
   - Build command: `npm install`
   - Start command: `npm start`
4. Environment variables:
   - `ANTHROPIC_API_KEY` = your key
   - `JWT_SECRET` = a long random string
   - `NODE_ENV` = production
5. For persistent database on Render free tier: add a **Render Disk** (under Advanced) mounted at `/data` and set `DB_PATH=/data/mindmatter.db`

## Deploy to Railway
1. Connect repo on railway.app
2. Add env vars: `ANTHROPIC_API_KEY`, `JWT_SECRET`
3. Railway auto-deploys — database persists automatically

## Custom domain
Add `app.mindmatterperformance.com` in your host's dashboard and point CNAME to the deployed URL.

---

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Your Anthropic API key |
| `JWT_SECRET` | Yes | Long random string for signing tokens |
| `PORT` | No | Server port (default 3000) |
| `DB_PATH` | No | SQLite database path (default ./data/mindmatter.db) |
| `ALLOWED_ORIGIN` | No | CORS allowed origin (default *) |
