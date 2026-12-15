/* Экспедиция Evolet — серверная логика (Vercel + Postgres). */
const crypto = require('crypto');
const zlib = require('zlib');
const bcrypt = require('bcryptjs');

const PTS = { chain: 150, multi: 120, sit: 80, quote: 100, odd: 80, field: 150, bridge: 300 };
const MULT = [1, .6, .3, .1], LOCKM = [3, 6, 10];
const RL = 90, TUG = 60, BSTEPS = 8, BETS = [0, 50, 100, 200];
const GN = ['', 'Красный свет, зелёный свет', 'Соты', 'Перетягивание каната', 'Шарики', 'Стеклянный мост'];
const TL = { chain: 'Цепочка', multi: 'Сеть связей', sit: 'Ситуация', quote: 'Чьи слова?', odd: 'Кто лишний', field: 'Полевое задание', bridge: 'Стеклянный мост' };

/* ---------- Секреты ---------- */
function gameKey() {
  const k = process.env.GAME_KEY || '';
  if (!/^[0-9a-f]{64}$/i.test(k)) throw new Error('GAME_KEY не задан');
  return Buffer.from(k, 'hex');
}
let DATA = null;
function data() {
  if (DATA) return DATA;
  const raw = Buffer.from(require('./gamedata.js'), 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', gameKey(), raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  const blob = JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(raw.subarray(28)), d.final()])).toString('utf8'));
  const core = require('./gamecore.js')(blob.content);
  const decks = {};
  DATA = { ...core, FA: blob.content.FA || {}, FW: blob.content.FW || {}, users: blob.users, deckOf: (slot, dep) => { const key = slot + '|' + dep; return decks[key] ??= core.deck(slot, core.FD.includes(dep) ? dep : ''); } };
  return DATA;
}
const sessKey = () => crypto.createHash('sha256').update('evolet-session:' + process.env.GAME_KEY).digest();

/* ---------- База данных ---------- */
let q;
function db() {
  if (q) return q;
  if (process.env.LOCAL_PG) { const { Pool } = require('pg'); const p = new Pool({ connectionString: process.env.LOCAL_PG }); q = (t, a = []) => p.query(t, a).then(r => r.rows); }
  else {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error('DATABASE_URL не задан');
    const { neon } = require('@neondatabase/serverless'); const s = neon(url); q = (t, a = []) => s.query(t, a);
  }
  return q;
}
let ready = null;
function init() {
  return ready ??= (async () => {
    const sql = db();
    await sql(`CREATE TABLE IF NOT EXISTS users(
      id SERIAL PRIMARY KEY, login TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin','team')), dep TEXT NOT NULL DEFAULT '', slot INTEGER UNIQUE,
      pw_ver INTEGER NOT NULL DEFAULT 1, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await sql(`CREATE TABLE IF NOT EXISTS team_state(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, state JSONB NOT NULL, ver INTEGER NOT NULL DEFAULT 0, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await sql(`CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value JSONB NOT NULL)`);
    await sql(`CREATE TABLE IF NOT EXISTS login_attempts(id SERIAL PRIMARY KEY, ip TEXT NOT NULL, login TEXT NOT NULL, ts BIGINT NOT NULL)`);
    const [{ n }] = await sql('SELECT COUNT(*)::int AS n FROM users');
    if (!n) {
      for (const u of data().users) await sql('INSERT INTO users(login,name,password_hash,role,dep,slot) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT (login) DO NOTHING', [u.login, u.name, u.hash, u.role, u.dep, u.slot]);
      await sql(`INSERT INTO settings(key,value) VALUES('zones','0'),('codes','{}'),('challenge','""') ON CONFLICT DO NOTHING`);
    }
    /* Разовое добавление команд, появившихся после запуска (например, ФО). Если админ потом удалит команду, она не вернётся. */
    for (const u of data().users.filter(x => x.added)) {
      const key = 'added:' + u.login;
      if ((await sql('SELECT 1 FROM settings WHERE key=$1', [key])).length) continue;
      const exists = (await sql('SELECT 1 FROM users WHERE lower(login)=lower($1)', [u.login])).length;
      if (!exists) {
        const used = (await sql('SELECT slot FROM users WHERE slot IS NOT NULL')).map(r => r.slot);
        let slot = used.includes(u.slot) ? null : u.slot;
        for (let i = 0; slot === null && i < 20; i++) if (!used.includes(i)) slot = i;
        if (slot !== null) await sql('INSERT INTO users(login,name,password_hash,role,dep,slot) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT (login) DO NOTHING', [u.login, u.name, u.hash, u.role, u.dep, slot]);
      }
      await sql('INSERT INTO settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT DO NOTHING', [key, JSON.stringify(Date.now())]);
    }
  })().catch(e => { ready = null; throw e; });
}
async function setting(k, def) { const r = await db()('SELECT value FROM settings WHERE key=$1', [k]); return r.length ? r[0].value : def; }
async function setSetting(k, v) { await db()('INSERT INTO settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value', [k, JSON.stringify(v)]); }

/* ---------- Сессии: подписанная cookie (HttpOnly, SameSite=Strict) ---------- */
const b64u = b => Buffer.from(b).toString('base64url');
function makeSession(u) {
  const body = b64u(JSON.stringify({ uid: u.id, v: u.pw_ver, csrf: crypto.randomBytes(24).toString('hex'), exp: Date.now() + 12 * 3600e3 }));
  return body + '.' + b64u(crypto.createHmac('sha256', sessKey()).update(body).digest());
}
function readSession(tok) {
  if (!tok || !tok.includes('.')) return null;
  const [body, sig] = tok.split('.');
  const want = b64u(crypto.createHmac('sha256', sessKey()).update(body).digest());
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try { const s = JSON.parse(Buffer.from(body, 'base64url').toString()); return s.exp > Date.now() ? s : null; } catch { return null; }
}
async function userFromSession(s) {
  if (!s) return null;
  const r = await db()('SELECT * FROM users WHERE id=$1', [s.uid]);
  return r.length && r[0].pw_ver === s.v ? r[0] : null;
}

/* ---------- Вход ---------- */
const norm = s => String(s || '').trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
const DUMMY = '$2a$10$m28STCo1QrYJXxlNmX15Aex9rQlc9DMXPtlC4019pOnRSdPxynX2.';
async function loginBlocked(ip, login) {
  const sql = db(), since = Date.now() - 600e3;
  await sql('DELETE FROM login_attempts WHERE ts<$1', [Date.now() - 86400e3]);
  const [a] = await sql('SELECT COUNT(*)::int AS n FROM login_attempts WHERE ip=$1 AND ts>$2', [ip, since]);
  const [b] = await sql('SELECT COUNT(*)::int AS n FROM login_attempts WHERE login=$1 AND ts>$2', [norm(login), since]);
  return a.n >= 10 || b.n >= 10;
}
async function tryLogin(ip, login, pw) {
  login = String(login || '').trim(); pw = String(pw || '');
  if (!login || !pw) return null;
  const users = await db()('SELECT * FROM users');
  const u = users.find(x => norm(x.login) === norm(login) || norm(x.name) === norm(login));
  const ok = await bcrypt.compare(pw, u ? u.password_hash : DUMMY);
  if (!u || !ok) { await db()('INSERT INTO login_attempts(ip,login,ts) VALUES($1,$2,$3)', [ip, norm(login), Date.now()]); return null; }
  return u;
}

/* ---------- Состояние команд ---------- */
const zoneOf = k => k >= 12 ? 5 : Math.floor(k / 3) + 1;
const blank = () => ({ pos: 0, score: 0, err: 0, tries: {}, lock: {}, hint: {}, bar: {}, dl: {}, nohint: -1, start: 0, fin: 0, br: 0 });
const deckOf = u => data().deckOf(u.slot, u.dep);
async function loadState(uid) {
  const r = await db()('SELECT state, ver FROM team_state WHERE user_id=$1', [uid]);
  return r.length ? { s: Object.assign(blank(), r[0].state), ver: r[0].ver, exists: true } : { s: blank(), ver: 0, exists: false };
}
/* Изменение состояния с защитой от одновременной записи с разных компьютеров (оптимистическая блокировка) */
async function mutate(uid, fn) {
  for (let i = 0; i < 6; i++) {
    const { s, ver, exists } = await loadState(uid);
    const out = await fn(s);
    if (!out || !out.save) return out ? out.res : null;
    const sql = db();
    const r = exists
      ? await sql('UPDATE team_state SET state=$1::jsonb, ver=ver+1, updated_at=now() WHERE user_id=$2 AND ver=$3 RETURNING ver', [JSON.stringify(s), uid, ver])
      : await sql('INSERT INTO team_state(user_id,state,ver) VALUES($1,$2::jsonb,1) ON CONFLICT (user_id) DO NOTHING RETURNING ver', [uid, JSON.stringify(s)]);
    if (r.length) return out.res;
  }
  return { ok: false, msg: 'Сервер занят. Попробуйте ещё раз.' };
}
const teamUsers = () => db()("SELECT id,login,name,dep,slot FROM users WHERE role='team' ORDER BY slot");
async function rivalOf(u) {
  const t = await teamUsers(); if (t.length < 2) return null;
  const want = t.find(x => x.slot === (u.slot ^ 1)); if (want) return want;
  const idx = t.findIndex(x => x.id === u.id); return t[(idx + 1) % t.length];
}

/* Автоматические изменения: старт, таймер «красного света», истечение таймера */
async function tick(u) {
  const zones = await setting('zones', 0); let msg = null;
  const s = await mutate(u.id, s => {
    const k = s.pos, now = Date.now(); let ch = false;
    if (!s.fin && k < 13 && zones >= zoneOf(k)) {
      const dk = deckOf(u), bar = dk.bars[k], bs = s.bar[k];
      const barPending = bar && !(bs && bs.done);
      if (!s.start && !barPending) { s.start = now; ch = true; }
      const dl = s.dl[k];
      if (dl && dl <= now) {
        delete s.dl[k]; const t = (s.tries[k] | 0) + 1; s.tries[k] = t; s.err++;
        s.lock[k] = now + LOCKM[Math.min(t - 1, 2)] * 60000; ch = true;
        msg = zoneOf(k) === 1 ? 'Красный свет! Команда замерла и выбывает из раунда.' : 'Время испытания вышло!';
      } else if (!barPending && s.start && zoneOf(k) === 1 && !dl && (s.lock[k] || 0) <= now) { s.dl[k] = now + RL * 1000; ch = true; }
    }
    return { save: ch, res: s };
  });
  return { s, msg, zones };
}
/* Стеклянный мост: при каждом обрушении порядок шагов и стороны плит перемешиваются случайно */
function bridgeStep(s, q, b) {
  const ord = Array.isArray(s.brOrd) && s.brOrd.length === q.steps.length ? s.brOrd : q.steps.map((_, i) => i);
  const st = q.steps[ord[b]], sw = Array.isArray(s.brSw) && s.brSw[b];
  return sw ? { ...st, L: st.R, R: st.L } : st;
}
function reshuffleBridge(s, n) {
  const ord = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [ord[i], ord[j]] = [ord[j], ord[i]]; }
  s.brOrd = ord; s.brSw = ord.map(() => crypto.randomInt(2) === 1);
}
/* Кодовое слово: принимаем и другую форму слова (удостоверения → удостоверение), если слово длинное */
function wordMatch(input, w) {
  const a = norm(input), b = norm(w);
  if (a === b) return true;
  if (b.length < 6 || Math.abs(a.length - b.length) > 2) return false;
  const stem = b.slice(0, b.length - 2);
  return a.startsWith(stem);
}
const md5 = s => crypto.createHash('md5').update(s).digest('hex');
async function roomView(u, s, zones) {
  const k = s.pos, now = Date.now(), G = data();
  const out = { k, zone: zoneOf(Math.min(k, 12)), zones };
  if (s.fin) return { ...out, kind: 'fin' };
  if (zones < zoneOf(k)) return { ...out, kind: 'closed' };
  const dk = deckOf(u), bar = dk.bars[k], bs = s.bar[k] || {};
  if (bar && !bs.done) {
    const b = G.BARS[bar.t];
    const v = { kind: 'bar', t: bar.t, title: b.t, desc: b.d, btn: b.b, mode: bs.mode || '', lock: bs.lock || 0 };
    if (bar.t === 'extra' || (bar.t === 'choice' && bs.mode === 'q')) v.q = bar.q.s;
    return { ...out, ...v };
  }
  const lock = s.lock[k] || 0, R = dk.rooms[k], q = R.q, hint = !!s.hint[k];
  const v = { kind: 'room', t: R.t, tl: TL[R.t], pts: PTS[R.t], hint, nohint: s.nohint >= k, lock: lock > now ? lock : 0, dl: s.dl[k] || 0 };
  switch (R.t) {
    case 'sit': case 'quote': {
      const ans = R.t === 'sit' ? q.a : [q.a]; let opts = G.ALL;
      if (hint) { const wrong = G.ALL.filter(x => !ans.includes(x)).sort((a, b) => md5(`h${u.slot}-${k}` + a) < md5(`h${u.slot}-${k}` + b) ? -1 : 1); const keep = [...ans, ...wrong.slice(0, 4)]; opts = G.ALL.filter(x => keep.includes(x)); }
      Object.assign(v, { s: R.t === 'quote' ? 'Какой отдел так говорит о себе? ' + q.s : q.s, opts }); break; }
    case 'multi': Object.assign(v, { s: q.s, opts: q.opts }); if (hint) v.count = q.ok.length; break;
    case 'odd': { let opts = q.opts; if (hint) { const j = opts.findIndex(x => x !== q.a); opts = opts.filter((_, i) => i !== j); } Object.assign(v, { s: q.s, opts }); break; }
    case 'chain': Object.assign(v, { s: q.s, sh: q.sh }); if (hint) { v.first = q.i[0]; v.last = q.i[q.i.length - 1]; } break;
    case 'field': Object.assign(v, { dep: q.d, depName: G.D[q.d][0], s: q.s }); break;
    case 'bridge': { const st = bridgeStep(s, q, s.br | 0); Object.assign(v, { b: s.br | 0, n: BSTEPS, s: st.s, L: st.L, R: st.R }); break; }
  }
  if (zoneOf(k) === 3) { const rv = await rivalOf(u); if (rv) { const rs = (await loadState(rv.id)).s; v.rival = { name: rv.name, ahead: rs.pos > k }; } }
  return { ...out, ...v };
}
async function leaderboard() {
  const t = await teamUsers();
  const st = await db()('SELECT user_id, state FROM team_state');
  const by = Object.fromEntries(st.map(r => [r.user_id, Object.assign(blank(), r.state)]));
  const rows = t.map(x => { const s = by[x.id] || blank(); return { id: x.id, name: x.name, pos: s.pos, score: s.score, err: s.err, fin: s.fin }; });
  rows.sort((a, b) => (!!b.fin - !!a.fin) || (a.fin && b.fin ? a.fin - b.fin : 0) || b.pos - a.pos || b.score - a.score);
  const solved = rows.reduce((a, r) => a + r.pos, 0);
  return { rows, bank: solved * 100, pc: rows.length ? solved / (rows.length * 13) : 0 };
}

/* ---------- Действия команды: вся проверка на сервере ---------- */
async function act(u, a, inp) {
  const zones = await setting('zones', 0), codes = await setting('codes', {}), challenge = await setting('challenge', '');
  const rv = await rivalOf(u), rivalPos = rv ? (await loadState(rv.id)).s.pos : 99;
  const G = data(), dk = deckOf(u);
  // bcrypt-проверки делаем до транзакции, чтобы не держать запись
  return mutate(u.id, async s => {
    const k = s.pos, now = Date.now(), fail = msg => ({ save: false, res: { ok: false, msg } });
    if (inp.k === undefined || +inp.k !== k) return fail('Ваша команда уже прошла эту комнату на другом компьютере.');
    if (s.fin) return fail('Игра уже завершена.');
    if (zones < zoneOf(k)) return fail('Эта игра ещё закрыта.');
    const bar = dk.bars[k], bs = s.bar[k] || {}, barPending = bar && !bs.done, res = { ok: true };
    if (a === 'bar') {
      if (!barPending) return fail('Испытание уже пройдено.');
      if ((bs.lock || 0) > now) return fail('Испытание ещё закрыто.');
      const t = bar.t, d = String(inp.do || ''), done = () => { s.bar[k] = { ...bs, done: true }; };
      if (d === 'accept' && ['timer', 'wait', 'nohint'].includes(t)) {
        done();
        if (t === 'timer') s.dl[k] = now + 150000;
        if (t === 'wait') s.lock[k] = now + 240000;
        if (t === 'nohint') s.nohint = Math.max(s.nohint, k + 1);
        if (!s.start) s.start = now;
      } else if (d === 'pay' && t === 'choice' && bs.mode !== 'q') { done(); s.score -= 60; res.msg = 'Новый пропуск: −60 баллов.'; }
      else if (d === 'quiz' && t === 'choice' && bs.mode !== 'q') { s.bar[k] = { mode: 'q' }; }
      else if (d === 'answer' && (t === 'extra' || (t === 'choice' && bs.mode === 'q'))) {
        const ok = bar.q.a.includes(String(inp.v || ''));
        if (t === 'choice') { done(); if (ok) res.msg = 'Испытание пройдено!'; else { s.score -= 100; s.err++; res.msg = 'Ошибка: минус 100 баллов.'; res.bad = true; } }
        else if (ok) { done(); res.msg = 'Испытание пройдено.'; }
        else { s.err++; s.bar[k] = { ...bs, lock: now + 180000 }; res.msg = 'Неверно. Раунд закрыт на 3 минуты.'; res.bad = true; }
      } else if (d === 'code' && t === 'team') {
        if (!challenge) return fail('Админ ещё не задал код для испытания.');
        if (!(await bcrypt.compare(norm(inp.code), challenge))) return { save: false, res: { ok: true, bad: true, msg: 'Неверный код.' } };
        done(); s.score += 50; res.msg = 'Союзники найдены: +50.';
      } else return fail('Действие недоступно.');
      return { save: true, res };
    }
    if (barPending) return fail('Сначала пройдите испытание.');
    if ((s.lock[k] || 0) > now) return fail('Команда выбыла из раунда — дождитесь окончания времени.');
    const R = dk.rooms[k], q = R.q, z = zoneOf(k), tries = s.tries[k] | 0;
    if (!s.start) s.start = now;
    if (a === 'hint') {
      if (R.t === 'field' || R.t === 'bridge' || s.nohint >= k || s.hint[k]) return fail('Подсказка недоступна.');
      s.hint[k] = true; return { save: true, res };
    }
    if (a === 'tile') {
      if (R.t !== 'bridge') return fail('Здесь нет моста.');
      const b = s.br | 0, st = bridgeStep(s, q, b), pick = inp.side === 'L' ? st.L : st.R;
      if (st.a.includes(pick)) {
        s.br = b + 1; res.good = true;
        if (s.br >= BSTEPS) { const p = Math.max(30, Math.round(PTS.bridge * MULT[Math.min(tries, 3)])); s.score += p; s.pos = 13; s.fin = now; res.msg = `Мост пройден! +${p}. Вы в финале.`; }
      } else { s.tries[k] = tries + 1; s.err++; s.br = 0; reshuffleBridge(s, q.steps.length); s.lock[k] = now + 120000; res.bad = true; res.msg = 'Плита треснула! Мост рушится: через 2 минуты начинаете сначала — шаги будут в другом порядке.'; }
      return { save: true, res };
    }
    if (a !== 'answer' || R.t === 'bridge') return fail('Неизвестное действие.');
    let ok = false;
    switch (R.t) {
      case 'sit': ok = q.a.includes(String(inp.v || '')); break;
      case 'quote': case 'odd': ok = String(inp.v || '') === q.a; break;
      case 'multi': ok = [...(inp.m || [])].map(String).sort().join('|') === [...q.ok].sort().join('|'); break;
      case 'chain': ok = (inp.o || []).map(String).join('|') === q.i.join('|'); break;
      case 'field': { const h = codes[q.d], w = G.FW[q.d]; if (h) ok = await bcrypt.compare(norm(inp.code), h); else if (w) ok = wordMatch(inp.code, w); else return fail('Кодовое слово для этого отдела не задано. Обратитесь к админу.'); break; }
    }
    const bet = z === 4 ? (inp.bet | 0) : 0;
    if (!BETS.includes(bet)) return fail('Неверная ставка.');
    if (bet > Math.max(0, s.score)) return fail(`Недостаточно баллов для ставки ${bet}: у команды ${s.score}. Выберите ставку поменьше.`);
    if (ok) {
      let pts = Math.round(PTS[R.t] * MULT[Math.min(tries, 3)]);
      if (s.hint[k]) pts = z === 2 ? 0 : Math.max(10, pts - 30);
      let bonus = '';
      if (z === 3 && rv && rivalPos <= k) { pts += TUG; bonus = ` Канат перетянут: +${TUG}.`; }
      if (bet) { pts += bet; bonus += ` Ставка ${bet} удвоена: +${bet}.`; }
      s.score += pts; s.pos = k + 1; delete s.dl[k];
      const key = R.t === 'sit' ? (q.k || '') : R.t === 'quote' ? `Это ${q.a} — ${G.D[q.a][0]}.` : R.t === 'field' ? `Хранитель ${q.d} пройден.` : 'Маршрут верный.';
      return { save: true, res: { ...res, good: true, pts, key: key + bonus, next: s.pos >= 12 ? 'На стеклянный мост →' : 'Дальше по лабиринту →' } };
    }
    s.tries[k] = tries + 1; s.err++; if (bet) s.score -= bet;
    const mins = R.t === 'field' ? 2 : LOCKM[Math.min(tries, 2)];
    s.lock[k] = now + mins * 60000; delete s.dl[k];
    return { save: true, res: { ok: true, bad: true, msg: `Неверно. Команда выбыла из раунда на ${mins} мин.` + (bet ? ` Ставка ${bet} сгорела: −${bet} баллов.` : '') } };
  });
}

module.exports = { GN, init, db, data, setting, setSetting, makeSession, readSession, userFromSession, loginBlocked, tryLogin, norm, zoneOf, blank, loadState, teamUsers, deckOf, tick, roomView, leaderboard, act, bcrypt, mutate };
