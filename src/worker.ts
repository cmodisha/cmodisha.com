import type { D1Database, Fetcher } from '@cloudflare/workers-types';
import { buildPushPayload, type PushSubscription as WebPushSubscription } from '@block65/webcrypto-web-push';

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  RESEND_API_KEY?: string;
}

const SESSION_COOKIE = 'cmo_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const ALLOWED_CATEGORIES = new Set([
  'schemes-welfare',
  'students-exams',
  'agriculture-livelihoods',
  'forms-citizen-services',
  'culture-heritage',
  'literature-study',
]);

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

async function readJsonBody<T = Record<string, unknown>>(request: Request): Promise<T | null> {
  try {
    const ct = request.headers.get('content-type') || '';
    if (!ct.toLowerCase().includes('application/json')) {
      return null;
    }
    const body = await request.json();
    if (body && typeof body === 'object') {
      return body as T;
    }
    return null;
  } catch {
    return null;
  }
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidHttpsUrl(raw: string): boolean {
  if (!raw || raw.length > 500) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && Boolean(u.hostname);
  } catch {
    return false;
  }
}

function isValidTargetUrl(raw: string): boolean {
  if (!raw) return true;
  if (raw.startsWith('/')) return !raw.startsWith('//') && raw.length <= 300;
  return isValidHttpsUrl(raw);
}

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function randomHex(byteLen = 16): string {
  const buf = new Uint8Array(byteLen);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

async function sha256Bytes(input: string): Promise<Uint8Array> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return new Uint8Array(digest);
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function timingSafeCompareStrings(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
  return timingSafeEqualBytes(ha, hb);
}

async function hmacSignHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return toHex(new Uint8Array(sig));
}

async function createSessionToken(secret: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonce = randomHex(16);
  const payload = `${exp}.${nonce}`;
  const sig = await hmacSignHex(secret, payload);
  return `${payload}.${sig}`;
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    cookies[name] = val;
  }
  return cookies;
}

async function verifyAdminRequest(request: Request, env: Env): Promise<boolean> {
  if (!env.SESSION_SECRET) return false;
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies[SESSION_COOKIE];
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || !nonce || !sig) return false;
  if (exp <= Math.floor(Date.now() / 1000)) return false;

  const expectedSig = await hmacSignHex(env.SESSION_SECRET, `${expStr}.${nonce}`);
  return timingSafeCompareStrings(sig, expectedSig);
}

function buildSessionCookie(value: string, maxAge: number, requestUrl: URL): string {
  const isLocalHttp =
    requestUrl.protocol === 'http:' &&
    (requestUrl.hostname === 'localhost' || requestUrl.hostname === '127.0.0.1');
  const secureFlag = isLocalHttp ? '' : '; Secure';
  return `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secureFlag}`;
}

function escapeCsvCell(val: unknown): string {
  let str = val === null || val === undefined ? '' : String(val);
  // Mitigate spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function htmlPage(title: string, bodyHtml: string, status = 200): Response {
  const doc = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${title} | Common Man Odisha</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f8f3ea; color: #131c26; display: grid; place-items: center; min-height: 100vh; padding: 1.5rem; }
    .box { max-width: 520px; background: #fffdf9; border: 1px solid rgba(15,76,92,0.22); border-radius: 16px; padding: 1.75rem; box-shadow: 0 12px 30px rgba(58,34,18,0.09); }
    h1 { margin: 0 0 0.65rem; font-size: 1.35rem; color: #06252f; }
    p { margin: 0 0 0.85rem; line-height: 1.6; color: #47525e; font-size: 0.95rem; }
    a { display: inline-block; margin-top: 0.5rem; padding: 0.55rem 1.05rem; border-radius: 10px; background: #0f4c5c; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 0.88rem; }
  </style>
</head>
<body>
  <main class="box">${bodyHtml}</main>
</body>
</html>`;
  return new Response(doc, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function sendWelcomeEmail(
  env: Env,
  email: string,
  lang: 'en' | 'or',
  unsubscribeToken: string
): Promise<void> {
  if (!env.RESEND_API_KEY) return;

  const unsubscribeUrl = `https://cmodisha.com/api/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  const isOr = lang === 'or';

  const subject = isOr
    ? 'Common Man Odisha କୁ ସ୍ୱାଗତ — ଆପଣଙ୍କ ଇମେଲ୍ ସବସ୍କ୍ରିପ୍ସନ୍ ସକ୍ରିୟ ହେଲା'
    : 'Welcome to Common Man Odisha — You’re Subscribed!';

  const enSectionHtml = `
      <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#06252f;">Welcome to Common Man Odisha</h1>
      <p style="margin:0 0 12px;font-size:15px;line-height:1.65;color:#131c26;">
        Thank you for subscribing to <strong>Common Man Odisha</strong> (cmodisha.com) — an independent bilingual platform dedicated to everyday societal reflections, verified citizen awareness guides, welfare schemes, cyber safety, and official Odisha portals.
      </p>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#47525e;">
        You will receive helpful updates whenever new English and Odia guides or essays are published. No spam — only clear, practical information for households across Odisha.
      </p>
      <p style="margin:0 0 18px;">
        <a href="https://cmodisha.com/en/" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#0f4c5c;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">Explore English Guides</a>
      </p>`;

  const orSectionHtml = `
      <h2 style="margin:0 0 12px;font-size:20px;line-height:1.4;color:#06252f;">Common Man Odisha କୁ ସ୍ୱାଗତ</h2>
      <p style="margin:0 0 12px;font-size:15px;line-height:1.75;color:#131c26;">
        <strong>Common Man Odisha</strong> (cmodisha.com) ରେ ସବସ୍କ୍ରାଇବ୍ କରିଥିବାରୁ ହାର୍ଦ୍ଦିକ ଧନ୍ୟବାଦ। ଏହା ଓଡ଼ିଶାର ସାଧାରଣ ମଣିଷଙ୍କ ପାଇଁ ଏକ ସ୍ୱାଧୀନ ଦ୍ୱିଭାଷୀ ମଞ୍ଚ — ଯେଉଁଠାରେ ସାମାଜିକ ଲେଖା, ସରକାରୀ ଯୋଜନା, ନାଗରିକ ଅଧିକାର, ସାଇବର ସୁରକ୍ଷା ଏବଂ ସରକାରୀ ପୋର୍ଟାଲ୍ ବିଷୟରେ ସରଳ ଓ ନିର୍ଭରଯୋଗ୍ୟ ମାର୍ଗଦର୍ଶିକା ପ୍ରକାଶିତ ହୁଏ।
      </p>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.75;color:#47525e;">
        ନୂଆ ଓଡ଼ିଆ ଓ ଇଂରାଜୀ ଲେଖା ପ୍ରକାଶିତ ହେଲେ ଆପଣଙ୍କୁ ଇମେଲ୍ ମାଧ୍ୟମରେ ସୂଚନା ମିଳିବ। କୌଣସି ଅନାବଶ୍ୟକ ଇମେଲ୍ ପଠାଯିବ ନାହିଁ।
      </p>
      <p style="margin:0 0 18px;">
        <a href="https://cmodisha.com/or/" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#0f4c5c;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">ଓଡ଼ିଆ ଲେଖା ପଢ଼ନ୍ତୁ</a>
      </p>`;

  const primaryHtml = isOr ? orSectionHtml : enSectionHtml;
  const secondaryHtml = isOr ? enSectionHtml : orSectionHtml;

  const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:24px 12px;background:#f8f3ea;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Noto Sans Oriya',sans-serif;color:#131c26;">
  <div style="max-width:580px;margin:0 auto;background:#fffdf9;border:1px solid #d8cec0;border-radius:14px;overflow:hidden;">
    <div style="background:#0f4c5c;padding:18px 24px;color:#ffffff;">
      <div style="font-size:18px;font-weight:700;letter-spacing:0.2px;">Common Man Odisha</div>
      <div style="font-size:12px;opacity:0.9;margin-top:4px;">Voices of Everyday Odisha · ସାଧାରଣ ମଣିଷର କଥା</div>
    </div>
    <div style="padding:24px;">
      ${primaryHtml}
      <hr style="border:none;border-top:1px solid #e6dfd3;margin:22px 0;" />
      ${secondaryHtml}
    </div>
    <div style="padding:16px 24px;background:#f4ede1;border-top:1px solid #e6dfd3;font-size:12px;line-height:1.6;color:#47525e;">
      <p style="margin:0 0 6px;">
        You are receiving this email because you subscribed at <a href="https://cmodisha.com" style="color:#0f4c5c;font-weight:600;">cmodisha.com</a>.
      </p>
      <p style="margin:0;">
        Don’t want these updates? <a href="${unsubscribeUrl}" style="color:#0f4c5c;font-weight:600;">Unsubscribe anytime</a> ·
        <a href="${unsubscribeUrl}" style="color:#0f4c5c;font-weight:600;">ଅନସବସ୍କ୍ରାଇବ୍ କରନ୍ତୁ</a>
      </p>
    </div>
  </div>
</body>
</html>`;

  const enText = [
    'Welcome to Common Man Odisha (cmodisha.com)!',
    '',
    'Thank you for subscribing to Common Man Odisha — an independent bilingual platform dedicated to everyday societal reflections, verified citizen awareness guides, welfare schemes, cyber safety, and official Odisha portals.',
    '',
    'Explore English guides: https://cmodisha.com/en/',
  ].join('\n');

  const orText = [
    'Common Man Odisha (cmodisha.com) କୁ ସ୍ୱାଗତ!',
    '',
    'Common Man Odisha ରେ ସବସ୍କ୍ରାଇବ୍ କରିଥିବାରୁ ହାର୍ଦ୍ଦିକ ଧନ୍ୟବାଦ। ନୂଆ ଓଡ଼ିଆ ଓ ଇଂରାଜୀ ନାଗରିକ ସଚେତନତା ମାର୍ଗଦର୍ଶିକା ଏବଂ ସାମାଜିକ ଲେଖା ପ୍ରକାଶିତ ହେଲେ ଆପଣଙ୍କୁ ଇମେଲ୍ ମାଧ୍ୟମରେ ସୂଚନା ମିଳିବ।',
    '',
    'ଓଡ଼ିଆ ଲେଖା ପଢ଼ନ୍ତୁ: https://cmodisha.com/or/',
  ].join('\n');

  const text = [
    isOr ? orText : enText,
    '',
    '---',
    '',
    isOr ? enText : orText,
    '',
    '---',
    `Unsubscribe / ଅନସବସ୍କ୍ରାଇବ୍ କରନ୍ତୁ: ${unsubscribeUrl}`,
  ].join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Common Man Odisha <updates@cmodisha.com>',
      to: [email],
      subject,
      html,
      text,
      headers: {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    console.error('Resend welcome email failed:', res.status, errBody);
  }
}

async function handlePublicApi(request: Request, env: Env, url: URL): Promise<Response | null> {
  const { pathname } = url;
  const method = request.method.toUpperCase();

  // 1. POST /api/subscribe
  if (pathname === '/api/subscribe' && method === 'POST') {
    const body = await readJsonBody<{ email?: unknown; lang?: unknown; website?: unknown }>(request);
    if (!body) return json({ ok: false, error: 'Invalid JSON request.' }, 400);

    // Honeypot
    if (cleanStr(body.website, 200)) {
      return json({ ok: true });
    }

    const email = cleanStr(body.email, 254).toLowerCase();
    const lang = body.lang === 'or' ? 'or' : 'en';
    if (!isValidEmail(email)) {
      return json({ ok: false, error: 'Please provide a valid email address.' }, 400);
    }

    const existing = await env.DB.prepare(
      'SELECT id, status, unsubscribe_token FROM subscribers WHERE email = ?'
    )
      .bind(email)
      .first<{ id: number; status: string; unsubscribe_token: string }>();

    if (existing) {
      if (existing.status === 'active') {
        return json({ ok: true, alreadySubscribed: true });
      }
      await env.DB.prepare(
        "UPDATE subscribers SET status = 'active', lang = ? WHERE id = ?"
      )
        .bind(lang, existing.id)
        .run();
      try {
        await sendWelcomeEmail(env, email, lang, existing.unsubscribe_token);
      } catch (err) {
        console.error('Welcome email error (reactivated):', err);
      }
      return json({ ok: true, reactivated: true });
    }

    const token = randomHex(20);
    await env.DB.prepare(
      "INSERT INTO subscribers (email, lang, status, unsubscribe_token) VALUES (?, ?, 'active', ?)"
    )
      .bind(email, lang, token)
      .run();

    try {
      await sendWelcomeEmail(env, email, lang, token);
    } catch (err) {
      console.error('Welcome email error (new):', err);
    }

    return json({ ok: true }, 201);
  }

  // 2. GET /api/unsubscribe?token=...
  if (pathname === '/api/unsubscribe' && method === 'GET') {
    const token = cleanStr(url.searchParams.get('token'), 120);
    if (!token) {
      return htmlPage(
        'Invalid Unsubscribe Link',
        `<h1>Invalid Unsubscribe Link</h1>
         <p>The unsubscribe link is missing a valid token.</p>
         <a href="/">Return to Common Man Odisha</a>`,
        400
      );
    }

    const result = await env.DB.prepare(
      "UPDATE subscribers SET status = 'unsubscribed' WHERE unsubscribe_token = ?"
    )
      .bind(token)
      .run();

    if ((result.meta?.changes ?? 0) === 0) {
      return htmlPage(
        'Unsubscribe Status',
        `<h1>Already Unsubscribed or Link Expired</h1>
         <p>We could not find an active subscription matching this link. You will not receive further emails.</p>
         <p>ଏହି ଲିଙ୍କ୍ ପାଇଁ କୌଣସି ସକ୍ରିୟ ସବସ୍କ୍ରିପ୍ସନ୍ ମିଳିଲା ନାହିଁ।</p>
         <a href="/">← Back to Common Man Odisha</a>`,
        200
      );
    }

    return htmlPage(
      'Unsubscribed',
      `<h1>You Have Been Unsubscribed</h1>
       <p>Your email address has been removed from Common Man Odisha updates. You can re-subscribe anytime on cmodisha.com.</p>
       <p>ଆପଣ ସଫଳତାର ସହ ଇମେଲ୍ ଅପଡେଟ୍‌ରୁ ଅନସବସ୍କ୍ରାଇବ୍ ହୋଇଛନ୍ତି।</p>
       <a href="/">← Back to Common Man Odisha</a>`,
      200
    );
  }

  // 3. POST /api/push/subscribe
  if (pathname === '/api/push/subscribe' && method === 'POST') {
    const body = await readJsonBody<{
      endpoint?: unknown;
      keys?: { p256dh?: unknown; auth?: unknown };
      p256dh?: unknown;
      auth?: unknown;
      lang?: unknown;
    }>(request);
    if (!body) return json({ ok: false, error: 'Invalid JSON request.' }, 400);

    const endpoint = cleanStr(body.endpoint, 1000);
    const p256dh = cleanStr(body.keys?.p256dh ?? body.p256dh, 300);
    const auth = cleanStr(body.keys?.auth ?? body.auth, 200);
    const lang = body.lang === 'or' ? 'or' : 'en';

    if (!isValidHttpsUrl(endpoint) || !p256dh || !auth) {
      return json({ ok: false, error: 'Invalid push subscription payload.' }, 400);
    }

    await env.DB.prepare(
      `INSERT INTO push_subscriptions (endpoint, p256dh, auth, lang)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET
         p256dh = excluded.p256dh,
         auth = excluded.auth,
         lang = excluded.lang`
    )
      .bind(endpoint, p256dh, auth, lang)
      .run();

    return json({ ok: true }, 201);
  }

  // 4. POST /api/push/unsubscribe
  if (pathname === '/api/push/unsubscribe' && method === 'POST') {
    const body = await readJsonBody<{ endpoint?: unknown }>(request);
    const endpoint = cleanStr(body?.endpoint, 1000);
    if (!endpoint) return json({ ok: false, error: 'Missing endpoint.' }, 400);

    await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?')
      .bind(endpoint)
      .run();

    return json({ ok: true });
  }

  // 5. GET /api/reader/resources?status=approved
  if (pathname === '/api/reader/resources' && method === 'GET') {
    const category = cleanStr(url.searchParams.get('category'), 60);
    const lang = cleanStr(url.searchParams.get('lang'), 10);
    const q = cleanStr(url.searchParams.get('q'), 120);

    const clauses: string[] = ["status = 'approved'"];
    const params: unknown[] = [];

    if (category && category !== 'all' && ALLOWED_CATEGORIES.has(category)) {
      clauses.push('category = ?');
      params.push(category);
    }
    if (lang === 'en' || lang === 'or') {
      clauses.push("(lang = ? OR lang = 'both')");
      params.push(lang);
    }
    if (q) {
      const like = `%${q}%`;
      clauses.push('(title LIKE ? OR description LIKE ? OR contributor_name LIKE ?)');
      params.push(like, like, like);
    }

    const sql = `SELECT id, title, description, url, category, lang, contributor_name, created_at, reviewed_at
                 FROM reader_resources
                 WHERE ${clauses.join(' AND ')}
                 ORDER BY COALESCE(reviewed_at, created_at) DESC, id DESC
                 LIMIT 200`;

    const res = await env.DB.prepare(sql).bind(...params).all();
    return json({ ok: true, resources: res.results || [] });
  }

  // 6. POST /api/reader/submit
  if (pathname === '/api/reader/submit' && method === 'POST') {
    const body = await readJsonBody<{
      title?: unknown;
      description?: unknown;
      url?: unknown;
      category?: unknown;
      lang?: unknown;
      contributor_name?: unknown;
      website?: unknown;
    }>(request);
    if (!body) return json({ ok: false, error: 'Invalid JSON request.' }, 400);

    // Honeypot
    if (cleanStr(body.website, 200)) {
      return json({ ok: true });
    }

    const title = cleanStr(body.title, 180);
    const description = cleanStr(body.description, 800);
    const resourceUrl = cleanStr(body.url, 500);
    const category = cleanStr(body.category, 60);
    const rawLang = cleanStr(body.lang, 10);
    const lang = rawLang === 'or' || rawLang === 'both' ? rawLang : 'en';
    const contributorName = cleanStr(body.contributor_name, 80) || 'Anonymous Reader';

    if (title.length < 3) {
      return json({ ok: false, error: 'Title must be at least 3 characters.' }, 400);
    }
    if (description.length < 10) {
      return json({ ok: false, error: 'Description must be at least 10 characters.' }, 400);
    }
    if (!isValidHttpsUrl(resourceUrl)) {
      return json({ ok: false, error: 'Please provide a valid https:// URL.' }, 400);
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      return json({ ok: false, error: 'Please choose a valid category.' }, 400);
    }

    await env.DB.prepare(
      `INSERT INTO reader_resources (title, description, url, category, lang, contributor_name, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`
    )
      .bind(title, description, resourceUrl, category, lang, contributorName)
      .run();

    return json({ ok: true, status: 'pending' }, 201);
  }

  // 7. GET /api/reader/requests (recently fulfilled requests)
  if (pathname === '/api/reader/requests' && method === 'GET') {
    const res = await env.DB.prepare(
      `SELECT id, topic, details, category, lang, requester_name, resolution_url, updated_at
       FROM reader_requests
       WHERE status = 'fulfilled'
       ORDER BY updated_at DESC, id DESC
       LIMIT 30`
    ).all();
    return json({ ok: true, requests: res.results || [] });
  }

  // 8. POST /api/reader/request
  if (pathname === '/api/reader/request' && method === 'POST') {
    const body = await readJsonBody<{
      topic?: unknown;
      details?: unknown;
      category?: unknown;
      lang?: unknown;
      requester_name?: unknown;
      website?: unknown;
    }>(request);
    if (!body) return json({ ok: false, error: 'Invalid JSON request.' }, 400);

    // Honeypot
    if (cleanStr(body.website, 200)) {
      return json({ ok: true });
    }

    const topic = cleanStr(body.topic, 180);
    const details = cleanStr(body.details, 800);
    const category = cleanStr(body.category, 60);
    const rawLang = cleanStr(body.lang, 10);
    const lang = rawLang === 'or' || rawLang === 'both' ? rawLang : 'en';
    const requesterName = cleanStr(body.requester_name, 80) || 'Anonymous Reader';

    if (topic.length < 4) {
      return json({ ok: false, error: 'Topic must be at least 4 characters.' }, 400);
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      return json({ ok: false, error: 'Please choose a valid category.' }, 400);
    }

    await env.DB.prepare(
      `INSERT INTO reader_requests (topic, details, category, lang, requester_name, status)
       VALUES (?, ?, ?, ?, ?, 'open')`
    )
      .bind(topic, details, category, lang, requesterName)
      .run();

    return json({ ok: true, status: 'open' }, 201);
  }

  return null;
}

async function handleAdminApi(request: Request, env: Env, url: URL): Promise<Response | null> {
  const { pathname } = url;
  const method = request.method.toUpperCase();

  // Auth routes (no existing session required)
  if (pathname === '/api/admin/login' && method === 'POST') {
    if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) {
      return json(
        { ok: false, error: 'Admin password secret is not configured yet on Cloudflare.' },
        503
      );
    }
    const body = await readJsonBody<{ password?: unknown }>(request);
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!password) {
      return json({ ok: false, error: 'Password is required.' }, 400);
    }

    const valid = await timingSafeCompareStrings(password, env.ADMIN_PASSWORD);
    if (!valid) {
      return json({ ok: false, error: 'Invalid password.' }, 401);
    }

    const token = await createSessionToken(env.SESSION_SECRET);
    return json(
      { ok: true },
      200,
      { 'Set-Cookie': buildSessionCookie(token, SESSION_TTL_SECONDS, url) }
    );
  }

  if (pathname === '/api/admin/logout' && method === 'POST') {
    return json(
      { ok: true },
      200,
      { 'Set-Cookie': buildSessionCookie('', 0, url) }
    );
  }

  // Enforce server-side auth on ALL other /api/admin/* endpoints
  const authed = await verifyAdminRequest(request, env);
  if (!authed) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }

  if (pathname === '/api/admin/session' && method === 'GET') {
    return json({ ok: true, authenticated: true });
  }

  // TAB 1: Reader Submissions
  if (pathname === '/api/admin/resources' && method === 'GET') {
    const status = cleanStr(url.searchParams.get('status'), 20);
    const hasFilter = status === 'pending' || status === 'approved' || status === 'rejected';

    const listQuery = hasFilter
      ? env.DB.prepare(
          'SELECT * FROM reader_resources WHERE status = ? ORDER BY created_at DESC, id DESC LIMIT 300'
        ).bind(status)
      : env.DB.prepare('SELECT * FROM reader_resources ORDER BY created_at DESC, id DESC LIMIT 300');

    const [listRes, countRes] = await Promise.all([
      listQuery.all(),
      env.DB.prepare('SELECT status, COUNT(*) as cnt FROM reader_resources GROUP BY status').all<{
        status: string;
        cnt: number;
      }>(),
    ]);

    const counts: Record<string, number> = { pending: 0, approved: 0, rejected: 0 };
    for (const row of countRes.results || []) {
      counts[row.status] = Number(row.cnt) || 0;
    }

    return json({ ok: true, resources: listRes.results || [], counts });
  }

  const resIdMatch = pathname.match(/^\/api\/admin\/resources\/(\d+)$/);
  if (resIdMatch) {
    const id = Number(resIdMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody<{ status?: unknown }>(request);
      const status = cleanStr(body?.status, 20);
      if (status !== 'approved' && status !== 'rejected' && status !== 'pending') {
        return json({ ok: false, error: 'Invalid status.' }, 400);
      }
      await env.DB.prepare(
        "UPDATE reader_resources SET status = ?, reviewed_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?"
      )
        .bind(status, id)
        .run();
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM reader_resources WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
  }

  // TAB 2: Reader Requests
  if (pathname === '/api/admin/requests' && method === 'GET') {
    const status = cleanStr(url.searchParams.get('status'), 20);
    const hasFilter = status === 'open' || status === 'fulfilled' || status === 'dismissed';

    const listQuery = hasFilter
      ? env.DB.prepare(
          'SELECT * FROM reader_requests WHERE status = ? ORDER BY created_at DESC, id DESC LIMIT 300'
        ).bind(status)
      : env.DB.prepare('SELECT * FROM reader_requests ORDER BY created_at DESC, id DESC LIMIT 300');

    const [listRes, countRes] = await Promise.all([
      listQuery.all(),
      env.DB.prepare('SELECT status, COUNT(*) as cnt FROM reader_requests GROUP BY status').all<{
        status: string;
        cnt: number;
      }>(),
    ]);

    const counts: Record<string, number> = { open: 0, fulfilled: 0, dismissed: 0 };
    for (const row of countRes.results || []) {
      counts[row.status] = Number(row.cnt) || 0;
    }

    return json({ ok: true, requests: listRes.results || [], counts });
  }

  const reqIdMatch = pathname.match(/^\/api\/admin\/requests\/(\d+)$/);
  if (reqIdMatch) {
    const id = Number(reqIdMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody<{ status?: unknown; resolution_url?: unknown }>(request);
      const status = cleanStr(body?.status, 20);
      const resolutionUrl = cleanStr(body?.resolution_url, 500);
      if (status !== 'fulfilled' && status !== 'dismissed' && status !== 'open') {
        return json({ ok: false, error: 'Invalid status.' }, 400);
      }
      if (resolutionUrl && !isValidTargetUrl(resolutionUrl)) {
        return json(
          { ok: false, error: 'Resolution URL must start with https:// or /' },
          400
        );
      }
      await env.DB.prepare(
        `UPDATE reader_requests
         SET status = ?, resolution_url = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
         WHERE id = ?`
      )
        .bind(status, resolutionUrl || null, id)
        .run();
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM reader_requests WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
  }

  // TAB 3: Email Subscribers
  if (pathname === '/api/admin/subscribers' && method === 'GET') {
    const q = cleanStr(url.searchParams.get('q'), 120);
    const listQuery = q
      ? env.DB.prepare(
          'SELECT id, email, lang, status, created_at FROM subscribers WHERE email LIKE ? ORDER BY created_at DESC, id DESC LIMIT 500'
        ).bind(`%${q}%`)
      : env.DB.prepare(
          'SELECT id, email, lang, status, created_at FROM subscribers ORDER BY created_at DESC, id DESC LIMIT 500'
        );

    const [listRes, statsRes] = await Promise.all([
      listQuery.all(),
      env.DB.prepare(
        "SELECT COUNT(*) as total, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active FROM subscribers"
      ).first<{ total: number; active: number | null }>(),
    ]);

    return json({
      ok: true,
      subscribers: listRes.results || [],
      total: Number(statsRes?.total) || 0,
      active: Number(statsRes?.active) || 0,
    });
  }

  if (pathname === '/api/admin/subscribers/export' && method === 'GET') {
    const res = await env.DB.prepare(
      'SELECT id, email, lang, status, created_at FROM subscribers ORDER BY created_at DESC, id DESC'
    ).all<{ id: number; email: string; lang: string; status: string; created_at: string }>();

    const lines = ['id,email,lang,status,created_at'];
    for (const row of res.results || []) {
      lines.push(
        [
          escapeCsvCell(row.id),
          escapeCsvCell(row.email),
          escapeCsvCell(row.lang),
          escapeCsvCell(row.status),
          escapeCsvCell(row.created_at),
        ].join(',')
      );
    }

    return new Response(lines.join('\r\n') + '\r\n', {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="cmodisha-subscribers.csv"',
        'Cache-Control': 'no-store',
      },
    });
  }

  const subIdMatch = pathname.match(/^\/api\/admin\/subscribers\/(\d+)$/);
  if (subIdMatch && method === 'DELETE') {
    const id = Number(subIdMatch[1]);
    await env.DB.prepare('DELETE FROM subscribers WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }

  // TAB 4: Browser Push Notifications
  if (pathname === '/api/admin/push/stats' && method === 'GET') {
    const row = await env.DB.prepare('SELECT COUNT(*) as cnt FROM push_subscriptions').first<{
      cnt: number;
    }>();
    return json({ ok: true, count: Number(row?.cnt) || 0 });
  }

  if (pathname === '/api/admin/push/send' && method === 'POST') {
    if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
      return json({ ok: false, error: 'VAPID keys are not configured.' }, 503);
    }

    const body = await readJsonBody<{ title?: unknown; message?: unknown; url?: unknown }>(request);
    if (!body) return json({ ok: false, error: 'Invalid JSON request.' }, 400);

    const title = cleanStr(body.title, 120);
    const message = cleanStr(body.message, 300);
    const targetUrl = cleanStr(body.url, 300) || '/';

    if (!title || !message) {
      return json({ ok: false, error: 'Title and message are required.' }, 400);
    }
    if (!isValidTargetUrl(targetUrl)) {
      return json({ ok: false, error: 'Target URL must start with / or https://' }, 400);
    }

    const subsRes = await env.DB.prepare(
      'SELECT id, endpoint, p256dh, auth FROM push_subscriptions'
    ).all<{ id: number; endpoint: string; p256dh: string; auth: string }>();

    const subs = subsRes.results || [];
    let sent = 0;
    let failed = 0;
    const expiredIds: number[] = [];

    const vapid = {
      subject: 'mailto:editor@cmodisha.com',
      publicKey: env.VAPID_PUBLIC_KEY,
      privateKey: env.VAPID_PRIVATE_KEY,
    };

    const payloadData = {
      title,
      body: message,
      url: targetUrl,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
    };

    const BATCH_SIZE = 15;
    for (let i = 0; i < subs.length; i += BATCH_SIZE) {
      const batch = subs.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(async (sub) => {
          try {
            const subscription: WebPushSubscription = {
              endpoint: sub.endpoint,
              expirationTime: null,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            };
            const built = await buildPushPayload(
              { data: payloadData, options: { ttl: 86400, urgency: 'normal' } },
              subscription,
              vapid
            );
            const pushRes = await fetch(sub.endpoint, {
              method: built.method,
              headers: built.headers,
              body: built.body,
            });
            if (pushRes.status === 404 || pushRes.status === 410) {
              expiredIds.push(sub.id);
              failed += 1;
            } else if (pushRes.ok) {
              sent += 1;
            } else {
              failed += 1;
            }
          } catch {
            failed += 1;
          }
        })
      );
    }

    let cleaned = 0;
    for (const id of expiredIds) {
      await env.DB.prepare('DELETE FROM push_subscriptions WHERE id = ?').bind(id).run();
      cleaned += 1;
    }

    return json({ ok: true, total: subs.length, sent, failed, cleaned });
  }

  return null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      try {
        if (url.pathname.startsWith('/api/admin/')) {
          const adminRes = await handleAdminApi(request, env, url);
          if (adminRes) return adminRes;
        } else {
          const pubRes = await handlePublicApi(request, env, url);
          if (pubRes) return pubRes;
        }
        return json({ ok: false, error: 'Not found' }, 404);
      } catch (err) {
        console.error('API error:', err);
        return json({ ok: false, error: 'Internal server error' }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
