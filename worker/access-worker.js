/**
 * Apex Quant · Access Key Worker (Cloudflare Workers + KV)
 *
 * Control de claves únicas con bloqueo a 1 solo dispositivo por clave (sin base de datos).
 *
 * Bindings requeridos en Cloudflare:
 * - KV Namespace: ACCESS_KEYS
 * - Secret:       ADMIN_TOKEN  (token largo aleatorio solo para ti)
 * - Var opcional: ALLOWED_ORIGIN (default: https://orbe7apps.github.io)
 */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateKey() {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
  return `APEX-${chars.slice(0, 4)}-${chars.slice(4, 8)}`
}

function normalizeKey(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
}

function isAllowedOrigin(origin, env) {
  if (!origin) return true
  const configured = (env.ALLOWED_ORIGIN || 'https://orbe7apps.github.io')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (configured.includes('*') || configured.includes(origin)) return true
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true
  return false
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || ''
  const allow = isAllowedOrigin(origin, env) && origin ? origin : (env.ALLOWED_ORIGIN || 'https://orbe7apps.github.io').split(',')[0].trim()
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function json(data, status, request, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(request, env),
    },
  })
}

function isAdminAuthorized(request, env) {
  const expected = String(env.ADMIN_TOKEN || '').trim()
  if (!expected) return false
  const auth = request.headers.get('Authorization') || ''
  const m = auth.match(/^Bearer\s+(.+)$/i)
  if (!m) return false
  return m[1].trim() === expected
}

async function readJson(request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) })
    }

    const url = new URL(request.url)
    const path = url.pathname.replace(/\/+$/, '') || '/'
    const kv = env.ACCESS_KEYS

    if (!kv) {
      return json({ ok: false, error: 'Falta binding KV ACCESS_KEYS en el Worker.' }, 500, request, env)
    }

    // Salud del servicio
    if (request.method === 'GET' && path === '/health') {
      return json({ ok: true, service: 'apex-quant-access' }, 200, request, env)
    }

    // Verificación pública de clave + binding por dispositivo
    if (request.method === 'POST' && path === '/verify') {
      const body = await readJson(request)
      const key = normalizeKey(body?.key)
      const deviceId = String(body?.deviceId || '').trim()

      if (!key || key.length < 6) {
        return json({ ok: false, code: 'INVALID_KEY', error: 'Ingresa una clave de acceso válida.' }, 400, request, env)
      }
      if (!deviceId || deviceId.length < 8) {
        return json({ ok: false, code: 'INVALID_DEVICE', error: 'Identificador de dispositivo inválido.' }, 400, request, env)
      }

      const rawRecord = await kv.get(`key:${key}`)
      if (!rawRecord) {
        return json({ ok: false, code: 'INVALID_KEY', error: 'Clave inválida o no encontrada.' }, 404, request, env)
      }

      const record = JSON.parse(rawRecord)
      if (record.revoked) {
        return json({ ok: false, code: 'REVOKED', error: 'Esta clave fue desactivada.' }, 403, request, env)
      }

      const now = Date.now()
      if (record.expiresAt && now > Date.parse(record.expiresAt)) {
        return json({ ok: false, code: 'EXPIRED', error: 'Esta clave ya venció. Solicita renovación.' }, 403, request, env)
      }

      if (record.boundDeviceId && record.boundDeviceId !== deviceId) {
        return json(
          {
            ok: false,
            code: 'KEY_IN_USE',
            error: 'Esta clave ya está activa en otro dispositivo.',
          },
          403,
          request,
          env,
        )
      }

      const nowIso = new Date(now).toISOString()
      if (!record.boundDeviceId) {
        record.boundDeviceId = deviceId
        record.boundAt = nowIso
      }
      record.lastSeenAt = nowIso
      await kv.put(`key:${key}`, JSON.stringify(record))

      return json(
        {
          ok: true,
          key,
          label: record.label || null,
          expiresAt: record.expiresAt || null,
          boundAt: record.boundAt,
        },
        200,
        request,
        env,
      )
    }

    // Rutas de administración (protegidas con ADMIN_TOKEN)
    if (path.startsWith('/admin/')) {
      if (!isAdminAuthorized(request, env)) {
        return json({ ok: false, error: 'No autorizado.' }, 401, request, env)
      }

      if (request.method === 'POST' && path === '/admin/create') {
        const body = (await readJson(request)) || {}
        const count = Math.max(1, Math.min(50, Number(body.count) || 1))
        const days = body.days === null ? null : Math.max(1, Math.min(3650, Number(body.days) || 30))
        const label = body.label ? String(body.label).trim().slice(0, 80) : ''
        const createdAt = new Date().toISOString()
        const expiresAt = days ? new Date(Date.now() + days * 86400_000).toISOString() : null

        const created = []
        for (let i = 0; i < count; i++) {
          let key = generateKey()
          while (await kv.get(`key:${key}`)) key = generateKey()
          const record = {
            key,
            label: count > 1 && label ? `${label} #${i + 1}` : label,
            createdAt,
            expiresAt,
            revoked: false,
            boundDeviceId: null,
            boundAt: null,
            lastSeenAt: null,
          }
          await kv.put(`key:${key}`, JSON.stringify(record))
          created.push(record)
        }
        return json({ ok: true, count: created.length, keys: created }, 201, request, env)
      }

      if (request.method === 'POST' && path === '/admin/revoke') {
        const body = await readJson(request)
        const key = normalizeKey(body?.key)
        const raw = await kv.get(`key:${key}`)
        if (!raw) return json({ ok: false, error: 'Clave no encontrada.' }, 404, request, env)
        const record = JSON.parse(raw)
        record.revoked = true
        record.revokedAt = new Date().toISOString()
        await kv.put(`key:${key}`, JSON.stringify(record))
        return json({ ok: true, key, revoked: true }, 200, request, env)
      }

      if (request.method === 'POST' && path === '/admin/reset-device') {
        const body = await readJson(request)
        const key = normalizeKey(body?.key)
        const raw = await kv.get(`key:${key}`)
        if (!raw) return json({ ok: false, error: 'Clave no encontrada.' }, 404, request, env)
        const record = JSON.parse(raw)
        record.boundDeviceId = null
        record.boundAt = null
        await kv.put(`key:${key}`, JSON.stringify(record))
        return json({ ok: true, key, deviceReset: true }, 200, request, env)
      }

      if (request.method === 'POST' && path === '/admin/reactivate') {
        const body = await readJson(request)
        const key = normalizeKey(body?.key)
        const raw = await kv.get(`key:${key}`)
        if (!raw) return json({ ok: false, error: 'Clave no encontrada.' }, 404, request, env)
        const record = JSON.parse(raw)
        record.revoked = false
        record.revokedAt = null
        await kv.put(`key:${key}`, JSON.stringify(record))
        return json({ ok: true, key, revoked: false }, 200, request, env)
      }

      if (request.method === 'GET' && path === '/admin/list') {
        const listed = await kv.list({ prefix: 'key:' })
        const items = []
        for (const entry of listed.keys) {
          const raw = await kv.get(entry.name)
          if (!raw) continue
          const r = JSON.parse(raw)
          items.push({
            key: r.key,
            label: r.label || '',
            createdAt: r.createdAt || null,
            expiresAt: r.expiresAt || null,
            revoked: Boolean(r.revoked),
            bound: Boolean(r.boundDeviceId),
            boundAt: r.boundAt || null,
            lastSeenAt: r.lastSeenAt || null,
          })
        }
        items.sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0))
        return json({ ok: true, count: items.length, keys: items }, 200, request, env)
      }
    }

    // Panel web personal del administrador (mismo dominio del Worker, sin exponerlo en la app pública)
    if (request.method === 'GET' && (path === '/admin' || path === '/')) {
      return new Response(ADMIN_PANEL_HTML, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Frame-Options': 'DENY',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }

    return json({ ok: false, error: 'Ruta no encontrada.' }, 404, request, env)
  },
}

const ADMIN_PANEL_HTML = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <title>Apex Quant · Gestor de Claves</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #0B0E14;
      --card: #121722;
      --card-2: #171D2B;
      --border: rgba(148, 163, 184, 0.14);
      --text: #F1F5F9;
      --muted: #94A3B8;
      --accent: #38BDF8;
      --ok: #34D399;
      --warn: #FBBF24;
      --bad: #F87171;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      background: radial-gradient(circle at 20% 0%, rgba(56,189,248,0.10), transparent 45%), var(--bg);
      color: var(--text);
      padding: 20px 16px 48px;
    }
    .wrap { max-width: 760px; margin: 0 auto; }
    .top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
    .brand { display: flex; align-items: center; gap: 10px; }
    .dot { width: 10px; height: 10px; border-radius: 999px; background: var(--accent); box-shadow: 0 0 12px rgba(56,189,248,.65); }
    h1 { font-size: 18px; margin: 0; letter-spacing: -0.02em; }
    .sub { font-size: 12px; color: var(--muted); margin-top: 2px; }
    .card {
      background: linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01));
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 16px;
      margin-bottom: 14px;
    }
    .row { display: flex; gap: 10px; flex-wrap: wrap; }
    .field { display: flex; flex-direction: column; gap: 6px; flex: 1; min-width: 140px; }
    label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; }
    input, select {
      width: 100%;
      background: var(--card-2);
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: 11px;
      padding: 10px 12px;
      font-size: 14px;
      outline: none;
    }
    input:focus, select:focus { border-color: rgba(56,189,248,.55); }
    button {
      border: 1px solid var(--border);
      background: var(--card-2);
      color: var(--text);
      border-radius: 11px;
      padding: 10px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: transform .08s ease, opacity .15s ease, border-color .15s ease;
    }
    button:active { transform: scale(.98); }
    button:disabled { opacity: .5; cursor: not-allowed; }
    .btn-primary {
      background: rgba(56,189,248,.16);
      border-color: rgba(56,189,248,.45);
      color: #E0F2FE;
    }
    .btn-ok { background: rgba(52,211,153,.14); border-color: rgba(52,211,153,.35); color: #A7F3D0; }
    .btn-warn { background: rgba(251,191,36,.12); border-color: rgba(251,191,36,.35); color: #FDE68A; }
    .btn-bad { background: rgba(248,113,113,.12); border-color: rgba(248,113,113,.35); color: #FECACA; }
    .btn-sm { padding: 7px 10px; font-size: 12px; border-radius: 9px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .kpi { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 12px; }
    .kpi .v { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
    .kpi .l { font-size: 11px; color: var(--muted); margin-top: 2px; }
    .tabs { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
    .tab { padding: 7px 12px; border-radius: 999px; font-size: 12px; white-space: nowrap; }
    .tab.active { background: rgba(56,189,248,.18); border-color: rgba(56,189,248,.5); color: #E0F2FE; }
    .list { display: flex; flex-direction: column; gap: 10px; }
    .item {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 13px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .item-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
    .key-code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; font-weight: 700; letter-spacing: .04em; }
    .badge {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 600;
      border: 1px solid transparent;
    }
    .b-ok { background: rgba(52,211,153,.14); color: #6EE7B7; border-color: rgba(52,211,153,.3); }
    .b-free { background: rgba(56,189,248,.14); color: #7DD3FC; border-color: rgba(56,189,248,.3); }
    .b-bad { background: rgba(248,113,113,.14); color: #FCA5A5; border-color: rgba(248,113,113,.3); }
    .b-warn { background: rgba(251,191,36,.14); color: #FCD34D; border-color: rgba(251,191,36,.3); }
    .meta { font-size: 12px; color: var(--muted); display: flex; gap: 12px; flex-wrap: wrap; }
    .actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .msg { font-size: 13px; padding: 10px 12px; border-radius: 10px; margin-top: 10px; display: none; }
    .msg.show { display: block; }
    .msg.err { background: rgba(248,113,113,.12); border: 1px solid rgba(248,113,113,.35); color: #FECACA; }
    .msg.ok { background: rgba(52,211,153,.12); border: 1px solid rgba(52,211,153,.35); color: #A7F3D0; }
    .hidden { display: none !important; }
    .empty { text-align: center; color: var(--muted); font-size: 13px; padding: 28px 12px; }
    @media (max-width: 520px) { .kpis { grid-template-columns: repeat(2, 1fr); } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <div class="brand">
        <div class="dot"></div>
        <div>
          <h1>Gestor de Claves</h1>
          <div class="sub">Apex Quant · Control personal (1 dispositivo por clave)</div>
        </div>
      </div>
      <div id="topActions" class="hidden" style="display:flex;gap:8px;">
        <button id="refreshBtn" class="btn-sm">Actualizar</button>
        <button id="logoutBtn" class="btn-sm btn-bad">Salir</button>
      </div>
    </div>

    <div id="loginCard" class="card">
      <div class="field">
        <label for="tokenInput">ADMIN_TOKEN</label>
        <input id="tokenInput" type="password" placeholder="Pega tu ADMIN_TOKEN de Cloudflare" autocomplete="off" />
      </div>
      <div style="margin-top:12px;display:flex;gap:10px;align-items:center;">
        <button id="loginBtn" class="btn-primary">Entrar al gestor</button>
        <span style="font-size:12px;color:var(--muted);">Se guarda solo en esta pestaña.</span>
      </div>
      <div id="loginMsg" class="msg"></div>
    </div>

    <div id="panel" class="hidden">
      <div class="kpis">
        <div class="kpi"><div class="v" id="kTotal">0</div><div class="l">Total</div></div>
        <div class="kpi"><div class="v" id="kBound" style="color:var(--ok)">0</div><div class="l">Activas (1 disp.)</div></div>
        <div class="kpi"><div class="v" id="kFree" style="color:var(--accent)">0</div><div class="l">Sin usar</div></div>
        <div class="kpi"><div class="v" id="kOff" style="color:var(--bad)">0</div><div class="l">Revocadas / Venc.</div></div>
      </div>

      <div class="card">
        <div class="row">
          <div class="field" style="flex:2;">
            <label for="newLabel">Nombre / Cliente</label>
            <input id="newLabel" placeholder="Ej: Carlos Perez" maxlength="80" />
          </div>
          <div class="field" style="max-width:150px;">
            <label for="newDays">Duración</label>
            <select id="newDays">
              <option value="7">7 días</option>
              <option value="30" selected>30 días</option>
              <option value="90">90 días</option>
              <option value="365">1 año</option>
              <option value="null">Sin vencimiento</option>
            </select>
          </div>
          <div class="field" style="max-width:110px;">
            <label for="newCount">Cantidad</label>
            <input id="newCount" type="number" min="1" max="50" value="1" />
          </div>
        </div>
        <div style="margin-top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
          <button id="createBtn" class="btn-primary">Generar clave(s)</button>
        </div>
        <div id="panelMsg" class="msg"></div>
      </div>

      <div class="card" style="padding:12px;">
        <div class="row" style="align-items:center;margin-bottom:10px;">
          <input id="searchInput" placeholder="Buscar por clave o cliente..." style="flex:1;" />
        </div>
        <div class="tabs" id="filterTabs">
          <button class="tab active" data-filter="all">Todas</button>
          <button class="tab" data-filter="bound">Activas</button>
          <button class="tab" data-filter="free">Sin usar</button>
          <button class="tab" data-filter="off">Revocadas / Venc.</button>
        </div>
      </div>

      <div id="keysList" class="list"></div>
    </div>
  </div>

  <script>
    const STORE_KEY = 'aq_admin_token';
    let token = sessionStorage.getItem(STORE_KEY) || '';
    let allKeys = [];
    let filter = 'all';

    const $ = (id) => document.getElementById(id);

    function showMsg(el, text, type) {
      el.textContent = text;
      el.className = 'msg show ' + type;
    }
    function hideMsg(el) { el.className = 'msg'; }

    function statusOf(k) {
      const expired = k.expiresAt && Date.now() > Date.parse(k.expiresAt);
      if (k.revoked) return { code: 'off', label: 'Revocada', cls: 'b-bad' };
      if (expired) return { code: 'off', label: 'Vencida', cls: 'b-warn' };
      if (k.bound) return { code: 'bound', label: 'Activa · 1 disp.', cls: 'b-ok' };
      return { code: 'free', label: 'Sin usar', cls: 'b-free' };
    }

    function fmtDate(iso) {
      if (!iso) return 'Sin límite';
      try {
        return new Date(iso).toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
      } catch { return iso; }
    }

    function fmtDateTime(iso) {
      if (!iso) return '—';
      try {
        return new Date(iso).toLocaleString('es-VE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      } catch { return iso; }
    }

    async function api(path, opts = {}) {
      const res = await fetch(path, {
        ...opts,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
          ...(opts.headers || {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || ('Error HTTP ' + res.status));
      return data;
    }

    function render() {
      const q = $('searchInput').value.trim().toLowerCase();
      let bound = 0, free = 0, off = 0;
      for (const k of allKeys) {
        const s = statusOf(k).code;
        if (s === 'bound') bound++;
        else if (s === 'free') free++;
        else off++;
      }
      $('kTotal').textContent = allKeys.length;
      $('kBound').textContent = bound;
      $('kFree').textContent = free;
      $('kOff').textContent = off;

      const filtered = allKeys.filter((k) => {
        const s = statusOf(k).code;
        if (filter !== 'all' && s !== filter) return false;
        if (!q) return true;
        return (k.key || '').toLowerCase().includes(q) || (k.label || '').toLowerCase().includes(q);
      });

      const list = $('keysList');
      if (!filtered.length) {
        list.innerHTML = '<div class="empty">No hay claves para mostrar con este filtro.</div>';
        return;
      }

      list.innerHTML = filtered.map((k) => {
        const st = statusOf(k);
        const safeLabel = (k.label || 'Sin nombre').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        return \`
          <div class="item">
            <div class="item-head">
              <div>
                <div class="key-code">\${k.key}</div>
                <div style="font-size:13px;color:#CBD5E1;margin-top:2px;">\${safeLabel}</div>
              </div>
              <span class="badge \${st.cls}">\${st.label}</span>
            </div>
            <div class="meta">
              <span>Vence: \${fmtDate(k.expiresAt)}</span>
              <span>Último uso: \${fmtDateTime(k.lastSeenAt)}</span>
            </div>
            <div class="actions">
              <button class="btn-sm btn-primary" data-act="copy" data-key="\${k.key}">Copiar</button>
              \${k.bound ? \`<button class="btn-sm btn-warn" data-act="reset" data-key="\${k.key}">Liberar dispositivo</button>\` : ''}
              \${k.revoked
                ? \`<button class="btn-sm btn-ok" data-act="reactivate" data-key="\${k.key}">Reactivar</button>\`
                : \`<button class="btn-sm btn-bad" data-act="revoke" data-key="\${k.key}">Revocar</button>\`}
            </div>
          </div>
        \`;
      }).join('');
    }

    async function loadList() {
      const data = await api('/admin/list', { method: 'GET' });
      allKeys = data.keys || [];
      render();
    }

    async function enterPanel() {
      await loadList();
      $('loginCard').classList.add('hidden');
      $('panel').classList.remove('hidden');
      $('topActions').classList.remove('hidden');
    }

    $('loginBtn').addEventListener('click', async () => {
      const val = $('tokenInput').value.trim();
      if (!val) return showMsg($('loginMsg'), 'Ingresa tu ADMIN_TOKEN.', 'err');
      token = val;
      $('loginBtn').disabled = true;
      hideMsg($('loginMsg'));
      try {
        await enterPanel();
        sessionStorage.setItem(STORE_KEY, token);
      } catch (e) {
        token = '';
        showMsg($('loginMsg'), e.message || 'Token inválido.', 'err');
      } finally {
        $('loginBtn').disabled = false;
      }
    });

    $('tokenInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('loginBtn').click(); });

    $('logoutBtn').addEventListener('click', () => {
      sessionStorage.removeItem(STORE_KEY);
      token = '';
      allKeys = [];
      $('tokenInput').value = '';
      $('panel').classList.add('hidden');
      $('topActions').classList.add('hidden');
      $('loginCard').classList.remove('hidden');
    });

    $('refreshBtn').addEventListener('click', async () => {
      try { await loadList(); showMsg($('panelMsg'), 'Lista actualizada.', 'ok'); }
      catch (e) { showMsg($('panelMsg'), e.message, 'err'); }
    });

    $('createBtn').addEventListener('click', async () => {
      const label = $('newLabel').value.trim();
      const rawDays = $('newDays').value;
      const days = rawDays === 'null' ? null : Number(rawDays);
      const count = Math.max(1, Math.min(50, Number($('newCount').value) || 1));
      $('createBtn').disabled = true;
      hideMsg($('panelMsg'));
      try {
        const res = await api('/admin/create', {
          method: 'POST',
          body: JSON.stringify({ count, days, label }),
        });
        $('newLabel').value = '';
        await loadList();
        const created = (res.keys || []).map((k) => k.key).join(', ');
        showMsg($('panelMsg'), 'Creada(s): ' + created, 'ok');
      } catch (e) {
        showMsg($('panelMsg'), e.message, 'err');
      } finally {
        $('createBtn').disabled = false;
      }
    });

    $('searchInput').addEventListener('input', render);

    $('filterTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-filter]');
      if (!btn) return;
      filter = btn.dataset.filter;
      document.querySelectorAll('#filterTabs .tab').forEach((t) => t.classList.toggle('active', t === btn));
      render();
    });

    $('keysList').addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      const key = btn.dataset.key;
      if (act === 'copy') {
        try {
          await navigator.clipboard.writeText(key);
          showMsg($('panelMsg'), 'Clave copiada: ' + key, 'ok');
        } catch {
          showMsg($('panelMsg'), 'Copia manualmente: ' + key, 'ok');
        }
        return;
      }
      if (act === 'revoke' && !confirm('¿Revocar la clave ' + key + '?')) return;
      if (act === 'reset' && !confirm('¿Liberar el dispositivo vinculado a ' + key + '?')) return;
      btn.disabled = true;
      try {
        const endpoint = act === 'reset' ? '/admin/reset-device' : act === 'reactivate' ? '/admin/reactivate' : '/admin/revoke';
        await api(endpoint, { method: 'POST', body: JSON.stringify({ key }) });
        await loadList();
        showMsg($('panelMsg'), 'Acción aplicada en ' + key + '.', 'ok');
      } catch (err) {
        showMsg($('panelMsg'), err.message, 'err');
      } finally {
        btn.disabled = false;
      }
    });

    if (token) {
      enterPanel().catch(() => {
        sessionStorage.removeItem(STORE_KEY);
        token = '';
      });
    }
  </script>
</body>
</html>`;

