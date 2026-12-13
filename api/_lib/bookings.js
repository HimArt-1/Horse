import { randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { bodyOf, clientIp, digest, isAdmin, sendJson } from './common.js';
import { registerLoginAttempt } from './db.js';
import { boothIds as booths } from '../../booth-layout.js';
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

function normalizePhone(value) {
  const digits = value.replace(/[٠-٩۰-۹]/g, digit => digit.charCodeAt(0) & 15)
    .replace(/[\s()-]/g, '').replace(/^00/, '+');
  if (/^0?5\d{8}$/.test(digits)) return '966' + digits.slice(-9);
  if (/^\+?9665\d{8}$/.test(digits)) return digits.slice(-12);
  if (/^\+(?!966)[1-9]\d{7,14}$/.test(digits)) return digits.slice(1);
  return '';
}

// The local server uses the same contract with an isolated disk store.
export async function serveBookings(req, res, admin, store = database, authorized = isAdmin) {
  const reply = (status, error) => sendJson(res, status, { error });
  try {
    if (admin && !authorized(req)) return reply(401, 'unauthorized');
    if (req.method === 'GET') {
      const rows = await store.list(admin);
      if (!admin) return sendJson(res, 200, { reserved: rows.map(row => row.booth) });
      return sendJson(res, 200, { booths, bookings: rows });
    }
    if (req.method !== 'POST') return reply(405, 'method_not_allowed');
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return reply(415, 'json_required');
    if (req.headers['sec-fetch-site'] === 'cross-site') return reply(403, 'forbidden');
    const { booth, action, id, name, phone } = bodyOf(req);
    if (!booths.includes(booth)) return reply(400, 'invalid_booth');
    if (admin && action === 'release') {
      if (typeof id !== 'string' || !uuid.test(id)) return reply(400, 'invalid_id');
      if (!await store.release(booth, id)) return reply(409, 'stale_booking');
      return sendJson(res, 200, { ok: true });
    }
    const row = { id: randomUUID(), booth, name: null, phone: null, created: Date.now() };
    if (admin) {
      if (action !== 'reserve') return reply(400, 'invalid_action');
    } else {
      if (typeof name !== 'string' || name.length > 80 || !/^[\p{L}\p{M} .’'-]+$/u.test(name)
          || (name.match(/\p{L}/gu) || []).length < 2) return reply(400, 'invalid_name');
      if (typeof phone !== 'string' || phone.length > 32 || !(row.phone = normalizePhone(phone))) return reply(400, 'invalid_phone');
      if (typeof id !== 'string' || !uuid.test(id)) return reply(400, 'invalid_id');
      if (!await store.allow(req)) return reply(429, 'rate_limited');
      row.id = id;
      row.name = name.trim().replace(/\s+/g, ' ');
    }
    if (!await store.reserve(row)) return reply(409, 'reserved');
    return sendJson(res, 201, { booth, reserved: true });
  } catch {
    return reply(503, 'bookings_unavailable');
  }
}

let ready;
async function connection() {
  const sql = neon(process.env.DATABASE_URL);
  if (!ready) ready = (async () => {
    await sql`CREATE TABLE IF NOT EXISTS ehr_booth_bookings (
      id UUID PRIMARY KEY, booth TEXT NOT NULL, name TEXT, phone TEXT,
      created BIGINT NOT NULL, released BIGINT
    )`;
    // Enforce availability across simultaneous requests, even on different instances.
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS ehr_active_booth
      ON ehr_booth_bookings (booth) WHERE released IS NULL`;
  })().catch(error => { ready = null; throw error; });
  await ready;
  return sql;
}

const database = {
  async list(admin) {
    const sql = await connection();
    if (!admin) return sql`SELECT booth FROM ehr_booth_bookings WHERE released IS NULL`;
    return sql`SELECT id, booth, name, phone, created, released FROM ehr_booth_bookings
      ORDER BY released DESC NULLS FIRST, created DESC LIMIT ${booths.length + 30}`;
  },
  async allow(req) {
    const key = 'booths:' + digest(clientIp(req));
    return await registerLoginAttempt(key, Date.now()) <= 6;
  },
  async reserve({ id, booth, name, phone, created }) {
    const sql = await connection();
    const saved = await sql`INSERT INTO ehr_booth_bookings (id, booth, name, phone, created)
      VALUES (${id}, ${booth}, ${name}, ${phone}, ${created})
      ON CONFLICT DO NOTHING RETURNING id`;
    if (saved.length) return true;
    // A network retry is safe only for the very same active request.
    const existing = await sql`SELECT id FROM ehr_booth_bookings WHERE id=${id}
      AND booth=${booth} AND name=${name} AND phone=${phone} AND released IS NULL`;
    return existing.length === 1;
  },
  async release(booth, id) {
    const sql = await connection();
    const rows = await sql`UPDATE ehr_booth_bookings SET released=${Date.now()}
      WHERE booth=${booth} AND id=${id} AND released IS NULL RETURNING id`;
    return rows.length === 1;
  }
};
