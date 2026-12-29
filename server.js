'use strict';
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const BASE = 'https://www.cafershub.com/api/v1';
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], scriptSrc: ["'self'"], connectSrc: ["'self'"], imgSrc: ["'self'", 'data:'] } } }));
app.use(express.json({ limit: '10kb' }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }));
app.use(express.static(path.join(__dirname, 'public')));

function apiKey(req, res, next) {
  if (!process.env.CAFERSHUB_API_KEY) return res.status(503).json({ error: 'API key not configured. Add CAFERSHUB_API_KEY in Render Environment.' });
  next();
}
async function cafers(pathname, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${BASE}${pathname}`, {
      ...options,
      signal: controller.signal,
      headers: { Authorization: `Bearer ${process.env.CAFERSHUB_API_KEY}`, Accept: 'application/json', ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(data?.error?.message || `CafersHub returned HTTP ${response.status}`);
      err.status = response.status; err.code = data?.error?.code || 'upstream_error';
      throw err;
    }
    return data;
  } finally { clearTimeout(timeout); }
}
function handleError(err, res) {
  const status = err.name === 'AbortError' ? 504 : (err.status || 502);
  res.status(status).json({ error: err.name === 'AbortError' ? 'CafersHub request timed out. Try again.' : err.message, code: err.code || 'upstream_error' });
}
app.get('/api/balance', apiKey, async (_req, res) => {
  try { res.json(await cafers('/balance')); } catch (e) { handleError(e, res); }
});
app.get('/api/bundles', apiKey, async (_req, res) => {
  try {
    const data = await cafers('/bundles');
    const bundles = (data.bundles || []).map(b => ({ id: b.id, network: b.network, name: b.name, volume_mb: b.volume_mb, price_pesewas: b.price_pesewas, price_ghs: Number(b.price_pesewas) / 100 }));
    res.json({ bundles });
  } catch (e) { handleError(e, res); }
});
app.get('/api/mtn-verification', apiKey, async (req, res) => {
  const phone = String(req.query.phone || '').trim();
  if (!phone) return res.status(400).json({ error: 'Enter an MTN phone number.' });
  if (!/^(?:0\d{9}|\+233\d{9}|233\d{9})$/.test(phone.replace(/[\s-]/g, ''))) return res.status(400).json({ error: 'Enter a valid Ghana phone number.' });
  try { res.json(await cafers(`/mtn-verification?phone=${encodeURIComponent(phone)}`)); } catch (e) { handleError(e, res); }
});
app.get('/healthz', (_req, res) => res.json({ ok: true }));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`CafersHub checker listening on ${PORT}`));
