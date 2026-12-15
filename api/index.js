/* Единая серверная функция Vercel: страницы, вход и API игры. */
const C = require('../lib/core.js');
const P = require('../lib/pages.js');
/* Отделы, которые можно выбрать для команды: 13 отделов с хранителями + отделы без хранителя (ФО) */
const EXTRA_DEPS = ['ФО'];
const teamDeps = G => [...G.FD, ...EXTRA_DEPS.filter(d => !G.FD.includes(d))];

const SEC = {
  'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'Cache-Control': 'no-store',
  'Strict-Transport-Security': 'max-age=31536000',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'"
};
function send(res, code, body, type = 'text/html; charset=utf-8', extra = {}) {
  res.writeHead(code, { ...SEC, 'Content-Type': type, ...extra }); res.end(body);
}
const json = (res, obj, code = 200) => send(res, code, JSON.stringify(obj), 'application/json; charset=utf-8');
const redirect = (res, to, extra = {}) => { res.writeHead(303, { ...SEC, Location: to, ...extra }); res.end(); };
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(x => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
const secure = req => (req.headers['x-forwarded-proto'] || '') === 'https';
const sessCookie = (req, val, maxAge) => `ev_sess=${val}; Path=/; HttpOnly; SameSite=Strict${secure(req) ? '; Secure' : ''}${maxAge !== undefined ? '; Max-Age=' + maxAge : ''}`;
const ip = req => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim().slice(0, 64);
async function body(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString() : req.body;
  let d = ''; for await (const ch of req) { d += ch; if (d.length > 1e5) break; } return d;
}
const parseForm = s => typeof s === 'object' ? s : Object.fromEntries(new URLSearchParams(s));
const parseJson = s => { if (typeof s === 'object' && s) return s; try { return JSON.parse(s || '{}') || {}; } catch { return {}; } };
const genPw = () => String(require('crypto').randomInt(100000, 1000000));

/* Для формы входа: отдельный токен CSRF в cookie (double-submit) */
function loginCsrf(req, res) {
  let t = cookies(req).ev_lc;
  if (!t || !/^[0-9a-f]{32}$/.test(t)) t = require('crypto').randomBytes(16).toString('hex');
  return t;
}

module.exports = async (req, res) => {
  try {
    await C.init();
    const url = new URL(req.url, 'http://x'), path = url.pathname.replace(/\/+$/, '') || '/', method = req.method;
    const sess = C.readSession(cookies(req).ev_sess), user = await C.userFromSession(sess);

    /* ---------- Вход / выход ---------- */
    if (path === '/login') {
      if (user) return redirect(res, user.role === 'admin' ? '/admin' : '/');
      const lc = loginCsrf(req, res), lcCookie = `ev_lc=${lc}; Path=/login; HttpOnly; SameSite=Strict${secure(req) ? '; Secure' : ''}`;
      if (method === 'POST') {
        const f = parseForm(await body(req));
        let err = '';
        if (!f.csrf || f.csrf !== cookies(req).ev_lc) err = 'Сессия устарела. Попробуйте ещё раз.';
        else if (await C.loginBlocked(ip(req), f.login)) err = 'Слишком много неудачных попыток. Подождите 10 минут.';
        else {
          const u = await C.tryLogin(ip(req), f.login, f.password);
          if (u) return redirect(res, u.role === 'admin' ? '/admin' : '/', { 'Set-Cookie': sessCookie(req, C.makeSession(u)) });
          err = 'Неверный логин или пароль.';
        }
        return send(res, 200, P.loginPage({ err, csrf: lc, login: f.login || '' }), undefined, { 'Set-Cookie': lcCookie });
      }
      return send(res, 200, P.loginPage({ err: '', csrf: lc, login: '' }), undefined, { 'Set-Cookie': lcCookie });
    }
    if (path === '/logout') {
      if (method === 'POST' && sess) { const f = parseForm(await body(req)); if (f.csrf !== sess.csrf) return redirect(res, '/'); }
      return redirect(res, '/login', { 'Set-Cookie': sessCookie(req, '', 0) });
    }

    /* ---------- API ---------- */
    if (path.startsWith('/api/')) {
      const a = path.slice(5);
      if (!user) return json(res, { error: 'auth' }, 401);
      if (method === 'POST' && req.headers['x-csrf'] !== sess.csrf) return json(res, { error: 'csrf' }, 403);
      const inp = method === 'POST' ? parseJson(await body(req)) : {};
      if (a === 'state') {
        if (user.role !== 'team') return json(res, { error: 'forbidden' }, 403);
        const { s, msg, zones } = await C.tick(user);
        return json(res, { me: { name: user.name, slot: user.slot }, st: { pos: s.pos, score: s.score, err: s.err, start: s.start, fin: s.fin },
          room: await C.roomView(user, s, zones), lead: (({ bank, pc }) => ({ bank, pc }))(await C.leaderboard()), msg, now: Date.now() });
      }
      if (['answer', 'hint', 'bar', 'tile'].includes(a)) {
        if (user.role !== 'team') return json(res, { error: 'forbidden' }, 403);
        if (method !== 'POST') return json(res, { error: 'method' }, 405);
        return json(res, await C.act(user, a, inp));
      }
      if (a.startsWith('admin_')) {
        if (user.role !== 'admin') return json(res, { error: 'forbidden' }, 403);
        const sql = C.db(), G = C.data();
        if (a === 'admin_state') {
          const teams = await C.teamUsers(), codes = await C.setting('codes', {}), who = {};
          for (const t of teams) {
            const s = (await C.loadState(t.id)).s; Object.assign(t, { pos: s.pos, score: s.score, err: s.err, fin: s.fin });
            for (const r of C.deckOf(t).rooms) if (r.t === 'field') (who[r.q.d] ??= []).push(t.name);
          }
          const fields = Object.entries(who).map(([d, names]) => ({ dep: d, depName: G.D[d][0], custom: !!codes[d], teams: names, q: G.FQ[d] || '', a: G.FA[d] || '', w: G.FW[d] || '' }));
          return json(res, { teams, zones: await C.setting('zones', 0), fields, challenge: !!(await C.setting('challenge', '')), deps: teamDeps(G), lead: await C.leaderboard(), gn: C.GN });
        }
        if (method !== 'POST') return json(res, { error: 'method' }, 405);
        switch (a) {
          case 'admin_zones': { const z = inp.z | 0; if (z < 0 || z > 5) return json(res, { ok: false, msg: 'Неверное значение' }); await C.setSetting('zones', z); return json(res, { ok: true }); }
          case 'admin_codes': {
            const codes = await C.setting('codes', {});
            for (const [d, w] of Object.entries(inp.codes || {})) if (G.FD.includes(d) && String(w).trim()) codes[d] = await C.bcrypt.hash(C.norm(w), 10);
            await C.setSetting('codes', codes);
            if (String(inp.challenge || '').trim()) await C.setSetting('challenge', await C.bcrypt.hash(C.norm(inp.challenge), 10));
            return json(res, { ok: true });
          }
          case 'admin_reset_codes': {
            const codes = await C.setting('codes', {});
            if (inp.dep) delete codes[inp.dep]; else for (const k of Object.keys(codes)) delete codes[k];
            await C.setSetting('codes', codes); return json(res, { ok: true });
          }
          case 'admin_add_team': {
            const login = String(inp.login || '').trim(), name = String(inp.name || '').trim(); let dep = String(inp.dep || '');
            if (!/^[a-zA-Z0-9_.-]{2,32}$/.test(login)) return json(res, { ok: false, msg: 'Логин: 2–32 латинских буквы, цифры, точка, дефис или _' });
            if (!name || name.length > 40) return json(res, { ok: false, msg: 'Название: от 1 до 40 символов' });
            if (dep && !teamDeps(G).includes(dep)) dep = '';
            const used = (await sql('SELECT slot FROM users WHERE slot IS NOT NULL')).map(r => r.slot);
            let slot = null; for (let i = 0; i < 20; i++) if (!used.includes(i)) { slot = i; break; }
            if (slot === null) return json(res, { ok: false, msg: 'Максимум 20 команд' });
            const pw = String(inp.password || '').trim() || genPw();
            if (pw.length < 6) return json(res, { ok: false, msg: 'Пароль — не короче 6 символов' });
            const exists = await sql('SELECT 1 FROM users WHERE lower(login)=lower($1)', [login]);
            if (exists.length) return json(res, { ok: false, msg: 'Такой логин уже есть' });
            await sql("INSERT INTO users(login,name,password_hash,role,dep,slot) VALUES($1,$2,$3,'team',$4,$5)", [login, name, await C.bcrypt.hash(pw, 10), dep, slot]);
            return json(res, { ok: true, login, password: pw });
          }
          case 'admin_update_team': {
            const name = String(inp.name || '').trim(); let dep = String(inp.dep || '');
            if (!name || name.length > 40) return json(res, { ok: false, msg: 'Название: от 1 до 40 символов' });
            if (dep && !teamDeps(G).includes(dep)) dep = '';
            await sql("UPDATE users SET name=$1, dep=$2 WHERE id=$3 AND role='team'", [name, dep, inp.id | 0]);
            return json(res, { ok: true });
          }
          case 'admin_password': {
            const pw = String(inp.password || '').trim() || genPw();
            if (pw.length < 6) return json(res, { ok: false, msg: 'Пароль — не короче 6 символов' });
            const r = await sql('UPDATE users SET password_hash=$1, pw_ver=pw_ver+1 WHERE id=$2 RETURNING *', [await C.bcrypt.hash(pw, 10), inp.id | 0]);
            const extra = r.length && r[0].id === user.id ? { 'Set-Cookie': sessCookie(req, C.makeSession(r[0])) } : {};
            return send(res, 200, JSON.stringify({ ok: true, password: pw }), 'application/json; charset=utf-8', extra);
          }
          case 'admin_score': {
            const id = inp.id | 0, d = Math.trunc(+inp.delta);
            if (!Number.isFinite(d) || d === 0 || Math.abs(d) > 10000) return json(res, { ok: false, msg: 'Введите число баллов, например 55 или -10' });
            const t = (await C.teamUsers()).find(x => x.id === id); if (!t) return json(res, { ok: false, msg: 'Команда не найдена' });
            const r = await C.mutate(id, async s => { s.score = (s.score | 0) + d; return { save: true, res: { ok: true, score: s.score } }; });
            return json(res, r);
          }
          case 'admin_reset_team': await sql('DELETE FROM team_state WHERE user_id=$1', [inp.id | 0]); return json(res, { ok: true });
          case 'admin_reset_all': await sql('DELETE FROM team_state'); return json(res, { ok: true });
          case 'admin_delete_team': await sql("DELETE FROM users WHERE id=$1 AND role='team'", [inp.id | 0]); return json(res, { ok: true });
        }
      }
      return json(res, { error: 'unknown' }, 404);
    }

    /* ---------- Защищённые страницы ---------- */
    if (!user) return redirect(res, '/login');
    if (path === '/admin') {
      if (user.role !== 'admin') return redirect(res, '/');
      return send(res, 200, P.adminPage({ csrf: sess.csrf, name: user.name, id: user.id }));
    }
    if (path === '/') {
      if (user.role !== 'team') return redirect(res, '/admin');
      return send(res, 200, P.gamePage({ csrf: sess.csrf, D: C.data().D, GN: C.GN }));
    }
    return send(res, 404, 'Не найдено', 'text/plain; charset=utf-8');
  } catch (e) {
    console.error('evolet:', e);
    const msg = /GAME_KEY|DATABASE_URL/.test(e.message) ? 'Сервер не настроен: ' + e.message + '. См. README.' : 'Ошибка сервера. Попробуйте ещё раз.';
    if ((req.url || '').startsWith('/api/')) return json(res, { ok: false, msg }, 500);
    return send(res, 500, msg, 'text/plain; charset=utf-8');
  }
};
