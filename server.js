const express = require('express'), Database = require('better-sqlite3'), crypto = require('crypto');
const db = new Database(__dirname + '/office.db');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, name TEXT, hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS clients(id INTEGER PRIMARY KEY, name TEXT NOT NULL, national_id TEXT, phone TEXT, email TEXT, address TEXT);
CREATE TABLE IF NOT EXISTS cases(id INTEGER PRIMARY KEY, case_no TEXT, title TEXT NOT NULL, client_id INTEGER NOT NULL REFERENCES clients(id), court TEXT, opponent TEXT, status TEXT DEFAULT 'جارية', next_session TEXT, agreed_fee REAL DEFAULT 0, notes TEXT);
CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY, case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE, amount REAL NOT NULL, paid_on TEXT, note TEXT);`);
// Each user sees only their own data. Existing rows are assigned to the first account.
for (const t of ['clients', 'cases', 'payments']) {
  if (!db.pragma(`table_info(${t})`).some(c => c.name === 'user_id')) db.exec(`ALTER TABLE ${t} ADD COLUMN user_id INTEGER`);
  db.exec(`UPDATE ${t} SET user_id=(SELECT MIN(id) FROM users) WHERE user_id IS NULL`);
}

// ---------- auth helpers ----------
const hashPw = pw => { const s = crypto.randomBytes(16).toString('hex'); return s + ':' + crypto.scryptSync(pw, s, 64).toString('hex'); };
const checkPw = (pw, h) => { const [s, k] = h.split(':'); return crypto.timingSafeEqual(crypto.scryptSync(pw, s, 64), Buffer.from(k, 'hex')); };
const cookie = q => Object.fromEntries((q.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(c => c[0]));
const startSession = (res, uid) => {
  const t = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(t, uid, Date.now() + 7 * 864e5);
  res.setHeader('Set-Cookie', `sid=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800`);
};
const auth = (q, r, next) => {
  db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
  const u = db.prepare('SELECT u.id,u.username FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?').get(cookie(q).sid || '');
  if (!u) return r.status(401).json({ error: 'يرجى تسجيل الدخول' });
  q.user = u; next();
};
const fails = {};

// ---------- captcha: random digits drawn as paths (no text in the SVG), one-time use ----------
const caps = new Map(), rnd = n => crypto.randomInt(n);
const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
const P = { a: [2, 2, 18, 2], b: [18, 2, 18, 16], c: [18, 16, 18, 30], d: [2, 30, 18, 30], e: [2, 16, 2, 30], f: [2, 2, 2, 16], g: [2, 16, 18, 16] };
const capOk = b => { const c = caps.get(b.cid); caps.delete(b.cid); return !!c && c.exp > Date.now() && c.code === String(b.captcha || '').trim(); };

const app = express();
app.use(express.json(), express.static(__dirname + '/public'));
app.use('/api', (q, r, n) => { r.set('Cache-Control', 'no-store'); n(); });

app.get('/api/captcha', (q, r) => {
  const code = Array.from({ length: 5 }, () => rnd(10)).join(''), id = crypto.randomBytes(8).toString('hex');
  for (const [k, v] of caps) if (v.exp < Date.now()) caps.delete(k);
  if (caps.size > 5000) caps.clear();
  caps.set(id, { code, exp: Date.now() + 3e5 });
  let g = '';
  [...code].forEach((d, i) => {
    const lines = [...SEG[d]].map(s => { const [x1, y1, x2, y2] = P[s].map(v => v + rnd(3) - 1); return `<path d="M${x1} ${y1}L${x2} ${y2}"/>`; }).join('');
    g += `<g transform="translate(${12 + i * 30} ${6 + rnd(8)}) rotate(${rnd(21) - 10} 10 16)">${lines}</g>`;
  });
  for (let i = 0; i < 6; i++) g += `<path stroke="#c9a96a" stroke-width="1.5" d="M${rnd(160)} ${rnd(50)}L${rnd(160)} ${rnd(50)}"/>`;
  r.json({ id, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 50" width="160" height="50" fill="none" stroke="#5a3d12" stroke-width="3" stroke-linecap="round">${g}</svg>` });
});

app.post('/api/signup', (q, r) => {
  if (!capOk(q.body)) return r.status(400).json({ error: 'رمز التحقق غير صحيح' });
  const username = String(q.body.username || '').trim().toLowerCase(), pw = String(q.body.password || '');
  if (!/^[a-z0-9_.-]{3,30}$/.test(username) || pw.length < 8) return r.status(400).json({ error: 'اسم المستخدم 3-30 حرفًا (إنجليزية وأرقام) وكلمة المرور 8 أحرف على الأقل' });
  if (db.prepare('SELECT 1 FROM users WHERE lower(username)=?').get(username)) return r.status(409).json({ error: 'اسم المستخدم مستخدم مسبقًا' });
  startSession(r, db.prepare('INSERT INTO users(username,hash) VALUES(?,?)').run(username, hashPw(pw)).lastInsertRowid);
  r.json({ ok: true });
});

app.post('/api/login', (q, r) => {
  const f = fails[q.ip] && Date.now() - fails[q.ip].t < 9e5 ? fails[q.ip] : { n: 0 };
  if (f.n >= 5) return r.status(429).json({ error: 'محاولات كثيرة. حاول مرة أخرى بعد 15 دقيقة' });
  if (!capOk(q.body)) return r.status(400).json({ error: 'رمز التحقق غير صحيح' });
  const u = db.prepare('SELECT * FROM users WHERE lower(username)=?').get(String(q.body.username || '').trim().toLowerCase());
  if (!u || !checkPw(String(q.body.password || ''), u.hash)) {
    fails[q.ip] = { n: f.n + 1, t: Date.now() };
    return r.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
  }
  delete fails[q.ip]; startSession(r, u.id); r.json({ ok: true });
});

app.post('/api/logout', (q, r) => {
  db.prepare('DELETE FROM sessions WHERE token=?').run(cookie(q).sid || '');
  r.setHeader('Set-Cookie', 'sid=; Max-Age=0; Path=/'); r.json({ ok: true });
});

app.use('/api', auth);
app.get('/api/me', (q, r) => r.json(q.user));
app.post('/api/password', (q, r) => {
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(q.user.id), { old, password } = q.body;
  if (!checkPw(String(old || ''), u.hash)) return r.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة' });
  if (!password || password.length < 8) return r.status(400).json({ error: 'كلمة المرور الجديدة 8 أحرف على الأقل' });
  db.prepare('UPDATE users SET hash=? WHERE id=?').run(hashPw(password), u.id);
  db.prepare('DELETE FROM sessions WHERE user_id=? AND token!=?').run(u.id, cookie(q).sid || '');
  r.json({ ok: true });
});

// ---------- data (scoped to the logged-in user) ----------
const T = {
  clients: ['name', 'national_id', 'phone', 'email', 'address'],
  cases: ['case_no', 'title', 'client_id', 'court', 'opponent', 'status', 'next_session', 'agreed_fee', 'notes'],
  payments: ['case_id', 'amount', 'paid_on', 'note']
};
const Q = {
  clients: 'SELECT c.*, (SELECT COUNT(*) FROM cases WHERE client_id=c.id) cases_count FROM clients c WHERE c.user_id=? ORDER BY c.id DESC',
  cases: 'SELECT cs.*, cl.name client_name, COALESCE((SELECT SUM(amount) FROM payments WHERE case_id=cs.id),0) paid FROM cases cs JOIN clients cl ON cl.id=cs.client_id WHERE cs.user_id=? ORDER BY cs.id DESC',
  payments: 'SELECT p.*, cs.title, cs.case_no, cl.name client_name FROM payments p JOIN cases cs ON cs.id=p.case_id JOIN clients cl ON cl.id=cs.client_id WHERE p.user_id=? ORDER BY p.id DESC'
};
const PARENT = { cases: ['clients', 'client_id'], payments: ['cases', 'case_id'] };
const ok = (res, f) => {
  try { res.json(f()); }
  catch (e) { res.status(400).json({ error: /FOREIGN/.test(e.message) ? 'لا يمكن الحذف: السجل مرتبط ببيانات أخرى' : 'تعذّر حفظ البيانات' }); }
};
for (const t in T) {
  const c = T[t], row = b => Object.fromEntries(c.map(k => [k, b[k] ?? null]));
  const own = (q, b) => { const p = PARENT[t]; if (p && !db.prepare(`SELECT 1 FROM ${p[0]} WHERE id=? AND user_id=?`).get(b[p[1]], q.user.id)) throw new Error('invalid'); };
  app.get('/api/' + t, (q, r) => r.json(db.prepare(Q[t]).all(q.user.id)));
  app.post('/api/' + t, (q, r) => ok(r, () => { own(q, q.body); return { id: db.prepare(`INSERT INTO ${t}(${c},user_id) VALUES(${c.map(k => '@' + k)},@uid)`).run({ ...row(q.body), uid: q.user.id }).lastInsertRowid }; }));
  app.put('/api/' + t + '/:id', (q, r) => ok(r, () => { own(q, q.body); db.prepare(`UPDATE ${t} SET ${c.map(k => k + '=@' + k)} WHERE id=@id AND user_id=@uid`).run({ ...row(q.body), id: +q.params.id, uid: q.user.id }); return { ok: true }; }));
  app.delete('/api/' + t + '/:id', (q, r) => ok(r, () => { db.prepare(`DELETE FROM ${t} WHERE id=? AND user_id=?`).run(+q.params.id, q.user.id); return { ok: true }; }));
}
app.listen(3000, '127.0.0.1', () => console.log('http://localhost:3000'));
