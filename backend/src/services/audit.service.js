const Audit = require('../models/audit.model');

const CATEGORIES = ['activity', 'security', 'system'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function record(entry) {
  const { req, res } = entry;
  const actor = entry.actor || req?.user || null;

  Audit.insert({
    category: entry.category || 'activity',
    action: entry.action,
    actor_id: actor?.id ?? null,
    actor_name: actor?.name ?? null,
    actor_role: actor?.role ?? null,
    entity_type: entry.entity_type ?? null,
    entity_id: entry.entity_id != null ? String(entry.entity_id) : null,
    entity_label: entry.entity_label ? String(entry.entity_label).slice(0, 150) : null,
    details: entry.details ?? null,
    ip: req?.ip ?? null,
    user_agent: req?.get?.('user-agent')?.slice(0, 255) ?? null,
    method: req?.method ?? null,
    path: req ? req.originalUrl.split('?')[0].replace(/\/qr\/[^/]+/, '/qr/:token').slice(0, 255) : null,
    status: entry.status ?? res?.statusCode ?? null,
  }).catch((err) => console.error('audit: could not write log entry:', err.message));
}

async function list(query) {
  const developer = query.scope === 'developer';
  let categories = developer ? CATEGORIES : ['activity'];
  if (developer && CATEGORIES.includes(query.category)) categories = [query.category];

  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 50, 1), 200);
  const page = Math.max(parseInt(query.page, 10) || 1, 1);

  const filters = {
    categories,
    action: query.action || null,
    q: String(query.q || '').trim().slice(0, 100) || null,
    from: DATE.test(query.from || '') ? query.from : null,
    to: DATE.test(query.to || '') ? query.to : null,
    limit,
    offset: (page - 1) * limit,
  };

  const [{ rows, total }, actions] = await Promise.all([
    Audit.list(filters),
    Audit.listActions(developer ? CATEGORIES : ['activity']),
  ]);
  return { logs: rows, total, page, limit, actions };
}

module.exports = { record, list };