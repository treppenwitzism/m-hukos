const { pool } = require('../config/db');
const AuditService = require('../services/audit.service');

const SENSITIVE = /pass|token|secret|hash/i;

function clean(value) {
  if (value == null) return value;
  if (typeof value === 'string') return value.length > 300 ? value.slice(0, 300) + '…' : value;
  if (Array.isArray(value)) return value.slice(0, 50).map(clean);
  if (typeof value === 'object' && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value).filter(([k]) => !SENSITIVE.test(k)).map(([k, v]) => [k, clean(v)])
    );
  }
  return value;
}

function same(a, b) {
  const x = a === true ? 1 : a === false ? 0 : a;
  const y = b === true ? 1 : b === false ? 0 : b;
  if (x == null || y == null || x === '' || y === '') return (x ?? '') === (y ?? '');
  if (!isNaN(x) && !isNaN(y)) return Number(x) === Number(y);
  return String(x) === String(y);
}

function diff(before, body) {
  const changes = {};
  for (const [key, to] of Object.entries(body || {})) {
    if (SENSITIVE.test(key) || !(key in before)) continue;
    if (!same(before[key], to)) changes[key] = { from: clean(before[key]), to: clean(to) };
  }
  return changes;
}

function findRow(sent) {
  if (!sent || typeof sent !== 'object') return null;
  return Object.values(sent).find((v) => v && typeof v === 'object' && !Array.isArray(v) && 'id' in v) || null;
}

function audit(action, opts = {}) {
  const {
    entity = null, table = null, idParam = 'id', label = null,
    category = 'activity', failAction = null, actorFromResponse = false, details = null,
  } = opts;

  return async (req, res, next) => {
    let before = null;
    try {
      if (table && req.params[idParam]) {
        const [rows] = await pool.query(`SELECT * FROM ${table} WHERE id = ?`, [req.params[idParam]]);
        before = rows[0] || null;
      }
    } catch (err) {
      console.error('audit: could not read the old row:', err.message);
    }

    let sent;
    const json = res.json.bind(res);
    res.json = (body) => { sent = body; return json(body); };

    res.on('finish', () => {
      try {
        const ok = res.statusCode < 400;
        if (!ok && !failAction) return;

        const row = before || findRow(sent);
        const id = req.params[idParam] ?? row?.id ?? null;
        const text = typeof label === 'function'
          ? label(row, id)
          : row?.name || row?.title || (id ? `#${id}` : null);

        let info;
        if (details) info = details(req, sent);
        else if (before && req.method === 'DELETE') info = { removed: clean(before) };
        else if (before) info = { changes: diff(before, req.body) };
        else info = { body: clean(req.body) };

        const actor = actorFromResponse && ok && row ? { id: row.id, name: row.name, role: row.role } : null;

        AuditService.record({
          req, res, actor, category,
          action: ok ? action : failAction,
          entity_type: entity,
          entity_id: id,
          entity_label: text,
          details: info,
        });
      } catch (err) {
        console.error('audit: could not build the log entry:', err.message);
      }
    });

    next();
  };
}

module.exports = { audit };